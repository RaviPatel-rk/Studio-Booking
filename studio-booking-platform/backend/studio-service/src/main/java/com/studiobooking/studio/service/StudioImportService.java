package com.studiobooking.studio.service;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.zip.ZipEntry;
import java.util.zip.ZipInputStream;

import com.studiobooking.studio.dto.StudioImportResult;
import com.studiobooking.studio.dto.StudioImportResult.RowResult;
import com.studiobooking.studio.dto.StudioRequest;
import com.studiobooking.studio.dto.StudioResponse;
import com.studiobooking.studio.entity.Amenity;
import com.studiobooking.studio.entity.Category;
import com.studiobooking.studio.entity.CategoryStatus;
import com.studiobooking.studio.exception.ApiException;
import com.studiobooking.studio.repository.AmenityRepository;
import com.studiobooking.studio.repository.CategoryRepository;
import jakarta.validation.ConstraintViolation;
import jakarta.validation.Validator;
import org.apache.poi.openxml4j.util.ZipSecureFile;
import org.apache.poi.ss.usermodel.Cell;
import org.apache.poi.ss.usermodel.CellStyle;
import org.apache.poi.ss.usermodel.DataFormatter;
import org.apache.poi.ss.usermodel.Font;
import org.apache.poi.ss.usermodel.Row;
import org.apache.poi.ss.usermodel.Sheet;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

/**
 * Bulk studio upload from a filled .xlsx.
 *
 * SECURITY. A file from an untrusted owner is one of the easier ways into a server, so the rules here are
 * deliberately strict and the order matters:
 * <ol>
 *   <li><b>Size.</b> Rejected over {@value #MAX_BYTES} bytes before anything is parsed.</li>
 *   <li><b>Real type, not the claimed one.</b> The first bytes must be the ZIP signature of an OOXML file; the
 *       filename and the browser's Content-Type are ignored. The old OLE2 .xls and anything else is refused.</li>
 *   <li><b>No macros.</b> The archive is scanned and rejected if it carries a VBA project (.xlsm smuggled in).</li>
 *   <li><b>No zip bomb.</b> POI's inflate-ratio guard is set, so a tiny file that expands to gigabytes is stopped.</li>
 *   <li><b>No active content is ever touched.</b> Only cell text is read, through a {@link DataFormatter}, so
 *       formulas are never evaluated and embedded images, drawings, OLE objects and external links are ignored
 *       entirely. Nothing from the file is written to disk or served back, which is why a booby-trapped image in the
 *       sheet is inert: we never extract it. (Studio photos are added separately, not through this import.)</li>
 *   <li><b>Bounded work.</b> At most {@value #MAX_ROWS} rows and the fixed set of columns are read.</li>
 *   <li><b>Same validation as the form.</b> Each row is turned into a {@link StudioRequest} and run through the exact
 *       bean-validation constraints the single-create endpoint uses, then created as a DRAFT pending approval, so a
 *       bulk upload can no more publish spam to the public site than the normal flow can.</li>
 * </ol>
 * Rows are independent: a bad row is reported, the good rows around it are still created.
 */
@Service
public class StudioImportService {

    private static final Logger log = LoggerFactory.getLogger(StudioImportService.class);

    static final long MAX_BYTES = 2L * 1024 * 1024;
    static final int MAX_ROWS = 200;
    private static final int MAX_ERRORS_PER_ROW = 12;
    private static final byte[] ZIP_SIGNATURE = {0x50, 0x4B, 0x03, 0x04};

    // Column order of the template. Changing this changes the template and the parser together.
    private static final String[] HEADERS = {
            "Name*", "Description", "Address line 1", "Address line 2", "City*", "State*",
            "Postal code", "Country", "Capacity", "Area (sq ft)",
            "Categories* (comma separated)", "Amenities (comma separated)", "Cancellation policy",
    };
    private static final int C_NAME = 0, C_DESC = 1, C_ADDR1 = 2, C_ADDR2 = 3, C_CITY = 4, C_STATE = 5,
            C_POSTAL = 6, C_COUNTRY = 7, C_CAPACITY = 8, C_AREA = 9, C_CATEGORIES = 10, C_AMENITIES = 11,
            C_CANCELLATION = 12;

    private final OwnerStudioService ownerStudioService;
    private final CategoryRepository categoryRepository;
    private final AmenityRepository amenityRepository;
    private final Validator validator;

    public StudioImportService(OwnerStudioService ownerStudioService, CategoryRepository categoryRepository,
                               AmenityRepository amenityRepository, Validator validator) {
        this.ownerStudioService = ownerStudioService;
        this.categoryRepository = categoryRepository;
        this.amenityRepository = amenityRepository;
        this.validator = validator;
    }

    // ---- parse + validate + create -------------------------------------------------------------------------------

    /** NOT transactional: each created row commits in its own transaction inside OwnerStudioService.create. */
    public StudioImportResult importStudios(Long ownerId, MultipartFile file) {
        byte[] bytes = readSafely(file);
        requireXlsx(bytes);

        // Name -> id for the categories/amenities an owner may reference by name in the sheet.
        Map<String, Long> categoryByName = activeCategoriesByName();
        Map<String, Long> amenityByName = amenitiesByName();

        ZipSecureFile.setMinInflateRatio(0.01); // a file must not expand by more than 100x: stops decompression bombs
        DataFormatter formatter = new DataFormatter();
        List<RowResult> rows = new ArrayList<>();
        int created = 0;

        try (XSSFWorkbook workbook = new XSSFWorkbook(new ByteArrayInputStream(bytes))) {
            if (workbook.getNumberOfSheets() == 0) {
                throw badRequest("The workbook has no sheets.");
            }
            Sheet sheet = workbook.getSheetAt(0);
            int last = sheet.getLastRowNum();
            if (last - 1 > MAX_ROWS) {
                throw badRequest("Too many rows: at most " + MAX_ROWS + " studios can be uploaded at once.");
            }

            for (int r = 1; r <= last; r++) { // row 0 is the header
                Row row = sheet.getRow(r);
                if (isBlank(row, formatter)) {
                    continue;
                }
                int rowNumber = r + 1; // 1-based, as Excel shows it
                RowResult result = processRow(ownerId, row, rowNumber, formatter, categoryByName, amenityByName);
                rows.add(result);
                if (result.ok()) {
                    created++;
                }
            }
        } catch (ApiException e) {
            throw e;
        } catch (Exception e) {
            // A corrupt or hostile file that got past the pre-checks lands here; no detail is leaked to the caller.
            log.warn("Rejected studio import for owner {}: {}", ownerId, e.toString());
            throw badRequest("The file could not be read as a valid .xlsx spreadsheet.");
        }

        return new StudioImportResult(rows.size(), created, rows.size() - created, rows);
    }

    private RowResult processRow(Long ownerId, Row row, int rowNumber, DataFormatter formatter,
                                 Map<String, Long> categoryByName, Map<String, Long> amenityByName) {
        List<String> errors = new ArrayList<>();
        String name = cell(row, C_NAME, formatter);

        Set<Long> categoryIds = resolveNames(cell(row, C_CATEGORIES, formatter), categoryByName, "category", errors);
        Set<Long> amenityIds = resolveNames(cell(row, C_AMENITIES, formatter), amenityByName, "amenity", errors);
        Integer capacity = parseInteger(cell(row, C_CAPACITY, formatter), "Capacity", errors);
        BigDecimal area = parseDecimal(cell(row, C_AREA, formatter), "Area (sq ft)", errors);

        StudioRequest request = new StudioRequest(
                name,
                blankToNull(cell(row, C_DESC, formatter)),
                blankToNull(cell(row, C_ADDR1, formatter)),
                blankToNull(cell(row, C_ADDR2, formatter)),
                cell(row, C_CITY, formatter),
                cell(row, C_STATE, formatter),
                blankToNull(cell(row, C_POSTAL, formatter)),
                blankToNull(cell(row, C_COUNTRY, formatter)),
                null, null,
                capacity,
                area,
                blankToNull(cell(row, C_CANCELLATION, formatter)),
                null,
                categoryIds,
                amenityIds);

        for (ConstraintViolation<StudioRequest> v : validator.validate(request)) {
            errors.add(v.getPropertyPath() + " " + v.getMessage());
        }

        if (!errors.isEmpty()) {
            return RowResult.failed(rowNumber, name, cap(errors));
        }

        try {
            StudioResponse studio = ownerStudioService.create(ownerId, request);
            return RowResult.created(rowNumber, name, studio.id());
        } catch (ApiException e) {
            return RowResult.failed(rowNumber, name, List.of(e.getMessage()));
        }
    }

    // ---- input hardening -----------------------------------------------------------------------------------------

    private byte[] readSafely(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw badRequest("No file was uploaded.");
        }
        if (file.getSize() > MAX_BYTES) {
            throw badRequest("The file is too large. The limit is " + (MAX_BYTES / (1024 * 1024)) + " MB.");
        }
        try {
            return file.getBytes();
        } catch (IOException e) {
            throw badRequest("The upload could not be read.");
        }
    }

    /** The file must really be an OOXML (.xlsx) archive and must not carry macros. Claimed type is not trusted. */
    private void requireXlsx(byte[] bytes) {
        if (bytes.length < 4 || !startsWith(bytes, ZIP_SIGNATURE)) {
            throw badRequest("That is not a .xlsx file. Download the template and fill it in.");
        }
        try (ZipInputStream zip = new ZipInputStream(new ByteArrayInputStream(bytes))) {
            ZipEntry entry;
            boolean looksLikeXlsx = false;
            while ((entry = zip.getNextEntry()) != null) {
                String entryName = entry.getName();
                if (entryName.contains("vbaProject.bin")) {
                    throw badRequest("Macro-enabled workbooks are not allowed. Save the file as a plain .xlsx.");
                }
                if (entryName.equals("[Content_Types].xml") || entryName.startsWith("xl/")) {
                    looksLikeXlsx = true;
                }
            }
            if (!looksLikeXlsx) {
                throw badRequest("That is not a valid .xlsx file.");
            }
        } catch (ApiException e) {
            throw e;
        } catch (IOException e) {
            throw badRequest("That is not a valid .xlsx file.");
        }
    }

    // ---- cell reading (text only, never evaluating formulas) ------------------------------------------------------

    private static String cell(Row row, int column, DataFormatter formatter) {
        if (row == null) {
            return "";
        }
        Cell c = row.getCell(column, Row.MissingCellPolicy.RETURN_BLANK_AS_NULL);
        if (c == null) {
            return "";
        }
        // formatCellValue returns a formula cell's cached result as text; it does not run the formula.
        return formatter.formatCellValue(c).trim();
    }

    private static boolean isBlank(Row row, DataFormatter formatter) {
        if (row == null) {
            return true;
        }
        for (int i = 0; i < HEADERS.length; i++) {
            if (!cell(row, i, formatter).isEmpty()) {
                return false;
            }
        }
        return true;
    }

    private Set<Long> resolveNames(String csv, Map<String, Long> byName, String kind, List<String> errors) {
        Set<Long> ids = new HashSet<>();
        if (csv.isEmpty()) {
            return ids;
        }
        for (String raw : csv.split(",")) {
            String key = raw.trim().toLowerCase();
            if (key.isEmpty()) {
                continue;
            }
            Long id = byName.get(key);
            if (id == null) {
                errors.add("Unknown " + kind + ": \"" + raw.trim() + "\"");
            } else {
                ids.add(id);
            }
        }
        return ids;
    }

    private static Integer parseInteger(String value, String label, List<String> errors) {
        if (value.isEmpty()) {
            return null;
        }
        try {
            return Integer.valueOf(value.replace(",", ""));
        } catch (NumberFormatException e) {
            errors.add(label + " must be a whole number");
            return null;
        }
    }

    private static BigDecimal parseDecimal(String value, String label, List<String> errors) {
        if (value.isEmpty()) {
            return null;
        }
        try {
            return new BigDecimal(value.replace(",", "").replace("₹", "").trim());
        } catch (NumberFormatException e) {
            errors.add(label + " must be a number");
            return null;
        }
    }

    private Map<String, Long> activeCategoriesByName() {
        Map<String, Long> map = new LinkedHashMap<>();
        for (Category c : categoryRepository.findByStatusOrderByNameAsc(CategoryStatus.ACTIVE)) {
            map.put(c.getName().toLowerCase(), c.getId());
        }
        return map;
    }

    private Map<String, Long> amenitiesByName() {
        Map<String, Long> map = new LinkedHashMap<>();
        for (Amenity a : amenityRepository.findAllByOrderByNameAsc()) {
            map.put(a.getName().toLowerCase(), a.getId());
        }
        return map;
    }

    // ---- template ------------------------------------------------------------------------------------------------

    /** The empty sheet an owner downloads, with a header row and a reference sheet of valid names. */
    public byte[] template() {
        try (XSSFWorkbook workbook = new XSSFWorkbook(); ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            Sheet sheet = workbook.createSheet("Studios");

            Font bold = workbook.createFont();
            bold.setBold(true);
            CellStyle header = workbook.createCellStyle();
            header.setFont(bold);

            Row headerRow = sheet.createRow(0);
            for (int i = 0; i < HEADERS.length; i++) {
                Cell c = headerRow.createCell(i);
                c.setCellValue(HEADERS[i]);
                c.setCellStyle(header);
                sheet.setColumnWidth(i, 22 * 256);
            }
            sheet.createFreezePane(0, 1);

            // One greyed example row so the shape is obvious. Owners delete or overwrite it.
            Row example = sheet.createRow(1);
            example.createCell(C_NAME).setCellValue("Sunlit Loft Studio");
            example.createCell(C_DESC).setCellValue("Bright 1200 sq ft loft with a cyc wall");
            example.createCell(C_CITY).setCellValue("Mumbai");
            example.createCell(C_STATE).setCellValue("Maharashtra");
            example.createCell(C_CAPACITY).setCellValue("25");
            example.createCell(C_AREA).setCellValue("1200");

            Sheet reference = workbook.createSheet("Valid names");
            Row note = reference.createRow(0);
            note.createCell(0).setCellValue("Columns marked * are required. Categories and amenities are "
                    + "comma separated and must match the names below exactly (case does not matter).");
            writeList(reference, 2, "Categories", categoryRepository.findByStatusOrderByNameAsc(CategoryStatus.ACTIVE)
                    .stream().map(Category::getName).toList());
            writeList(reference, 2, "Amenities", amenityRepository.findAllByOrderByNameAsc()
                    .stream().map(Amenity::getName).toList(), 2);
            reference.setColumnWidth(0, 40 * 256);
            reference.setColumnWidth(2, 40 * 256);

            workbook.write(out);
            return out.toByteArray();
        } catch (IOException e) {
            throw new ApiException(HttpStatus.INTERNAL_SERVER_ERROR, "Could not build the template");
        }
    }

    private static void writeList(Sheet sheet, int startRow, String title, List<String> values) {
        writeList(sheet, startRow, title, values, 0);
    }

    private static void writeList(Sheet sheet, int startRow, String title, List<String> values, int column) {
        Row titleRow = row(sheet, startRow);
        titleRow.createCell(column).setCellValue(title);
        for (int i = 0; i < values.size(); i++) {
            row(sheet, startRow + 1 + i).createCell(column).setCellValue(values.get(i));
        }
    }

    private static Row row(Sheet sheet, int index) {
        Row existing = sheet.getRow(index);
        return existing != null ? existing : sheet.createRow(index);
    }

    // ---- helpers -------------------------------------------------------------------------------------------------

    private static boolean startsWith(byte[] bytes, byte[] prefix) {
        return bytes.length >= prefix.length && Arrays.equals(bytes, 0, prefix.length, prefix, 0, prefix.length);
    }

    private static String blankToNull(String value) {
        return value.isEmpty() ? null : value;
    }

    private static List<String> cap(List<String> errors) {
        return errors.size() <= MAX_ERRORS_PER_ROW ? errors : errors.subList(0, MAX_ERRORS_PER_ROW);
    }

    private static ApiException badRequest(String message) {
        return new ApiException(HttpStatus.BAD_REQUEST, message);
    }
}
