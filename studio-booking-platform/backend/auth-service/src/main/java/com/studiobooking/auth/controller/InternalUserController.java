package com.studiobooking.auth.controller;

import com.studiobooking.auth.entity.User;
import com.studiobooking.auth.repository.UserRepository;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * Service-to-service lookups. The gateway does not route /internal, so this is only
 * reachable from inside the network. Only the display name is returned, nothing private.
 */
@RestController
@RequestMapping("/internal/v1/users")
public class InternalUserController {

    private final UserRepository userRepository;

    public InternalUserController(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    /** GET /internal/v1/users/names?ids=1,2,3 returns {"1":"Asha","2":"Ravi"}. */
    @GetMapping("/names")
    public Map<Long, String> names(@RequestParam List<Long> ids) {
        Map<Long, String> result = new LinkedHashMap<>();
        for (User user : userRepository.findAllById(ids)) {
            result.put(user.getId(), user.getName());
        }
        return result;
    }
}
