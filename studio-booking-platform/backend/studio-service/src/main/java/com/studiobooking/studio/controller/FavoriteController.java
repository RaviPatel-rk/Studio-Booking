package com.studiobooking.studio.controller;

import java.util.List;

import com.studiobooking.studio.dto.PageResponse;
import com.studiobooking.studio.dto.StudioSummary;
import com.studiobooking.studio.security.CallerContext;
import com.studiobooking.studio.service.FavoriteService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** The caller's own saved studios. Any logged-in user. */
@RestController
@RequestMapping("/api/v1/users/me/favorites")
public class FavoriteController {

    private static final String USER_ID = "X-User-Id";

    private final FavoriteService favoriteService;

    public FavoriteController(FavoriteService favoriteService) {
        this.favoriteService = favoriteService;
    }

    @GetMapping
    public PageResponse<StudioSummary> list(@RequestHeader(value = USER_ID, required = false) String userId,
                                            @RequestParam(defaultValue = "0") int page,
                                            @RequestParam(defaultValue = "20") int size) {
        return favoriteService.list(CallerContext.userId(userId), page, size);
    }

    /** Only the studio ids, to mark the hearts on a result page. */
    @GetMapping("/ids")
    public List<Long> ids(@RequestHeader(value = USER_ID, required = false) String userId) {
        return favoriteService.ids(CallerContext.userId(userId));
    }

    @PutMapping("/{studioId}")
    public ResponseEntity<Void> add(@RequestHeader(value = USER_ID, required = false) String userId,
                                    @PathVariable Long studioId) {
        favoriteService.add(CallerContext.userId(userId), studioId);
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/{studioId}")
    public ResponseEntity<Void> remove(@RequestHeader(value = USER_ID, required = false) String userId,
                                       @PathVariable Long studioId) {
        favoriteService.remove(CallerContext.userId(userId), studioId);
        return ResponseEntity.noContent().build();
    }
}
