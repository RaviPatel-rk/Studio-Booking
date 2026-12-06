package com.studiobooking.studio.dto;

import java.util.List;

/**
 * The outcome of a bulk upload. Rows are processed independently: valid rows are created as DRAFT studios and
 * invalid rows are reported, so one bad row does not sink the whole sheet. `rows` is in sheet order.
 */
public record StudioImportResult(int totalRows, int created, int failed, List<RowResult> rows) {

    /** One spreadsheet row. rowNumber is the 1-based number the user sees in Excel (header is row 1). */
    public record RowResult(int rowNumber, String name, Long studioId, boolean ok, List<String> errors) {

        public static RowResult created(int rowNumber, String name, Long studioId) {
            return new RowResult(rowNumber, name, studioId, true, List.of());
        }

        public static RowResult failed(int rowNumber, String name, List<String> errors) {
            return new RowResult(rowNumber, name, null, false, errors);
        }
    }
}
