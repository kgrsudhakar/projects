package com.insurance.api.auth.controller;
import com.insurance.api.auth.dto.UserResponse;
import com.insurance.api.auth.dto.AuthResponse;
import com.insurance.api.auth.dto.LoginRequest;
import com.insurance.api.auth.dto.RegisterRequest;
import com.insurance.api.auth.entity.User;
import com.insurance.api.auth.service.AuthService;

import jakarta.validation.Valid;

import lombok.RequiredArgsConstructor;

import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/auth")
@RequiredArgsConstructor
public class AuthController {

    private final AuthService authService;

    @PostMapping("/register")
    public AuthResponse register(
            @Valid @RequestBody RegisterRequest request) {

        return authService.register(request);
    }

    @PostMapping("/login")
    public AuthResponse login(
            @Valid @RequestBody LoginRequest request) {

        return authService.login(request);
    }

    @GetMapping("/me")
public UserResponse me(
        @AuthenticationPrincipal User user) {

    return new UserResponse(
            user.getId(),
            user.getFirstName(),
            user.getLastName(),
            user.getEmail(),
            user.getRole().name(),
            user.getEnabled()
    );
}
}