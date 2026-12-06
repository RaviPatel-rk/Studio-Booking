package com.studiobooking.studio.controller;

import java.util.List;

import com.studiobooking.studio.dto.AddOnResponse;
import com.studiobooking.studio.entity.AddOnCategory;
import com.studiobooking.studio.service.AddOnService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** The public add-on catalogue (GET only; permitted at the gateway). */
@RestController
@RequestMapping("/api/v1/add-ons")
public class PublicAddOnController {

    private final AddOnService service;

    public PublicAddOnController(AddOnService service) {
        this.service = service;
    }

    @GetMapping
    public List<AddOnResponse> list(@RequestParam(required = false) AddOnCategory category) {
        return service.publicList(category);
    }
}
