package com.insurance.api.auth.dto;

public record AuthResponse(
        String accessToken,
        String tokenType,
        String message
) {
}