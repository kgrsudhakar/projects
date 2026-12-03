package com.insurance.api.auth.service;

import com.insurance.api.auth.dto.AuthResponse;
import com.insurance.api.auth.dto.LoginRequest;
import com.insurance.api.auth.dto.RegisterRequest;
import com.insurance.api.auth.entity.Role;
import com.insurance.api.auth.entity.User;
import com.insurance.api.auth.repository.UserRepository;
import com.insurance.api.security.JwtService;

import lombok.RequiredArgsConstructor;

import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class AuthService {

    private final UserRepository userRepository;

    private final PasswordEncoder passwordEncoder;

    private final JwtService jwtService;

    private final AuthenticationManager authenticationManager;

    public AuthResponse register(RegisterRequest request) {

        if (userRepository.existsByEmail(request.email())) {

            throw new IllegalArgumentException(
                    "Email already registered"
            );
        }

        User user = User.builder()
                .firstName(request.firstName())
                .lastName(request.lastName())
                .email(request.email().toLowerCase())
                .password(
                        passwordEncoder.encode(
                                request.password()
                        )
                )
                .role(Role.CUSTOMER)
                .enabled(true)
                .build();

        User savedUser =
                userRepository.save(user);

        String token =
                jwtService.generateToken(savedUser);

        return buildAuthResponse(
                savedUser,
                token
        );
    }

    public AuthResponse login(LoginRequest request) {

        Authentication authentication =
                authenticationManager.authenticate(
                        new UsernamePasswordAuthenticationToken(
                                request.email().toLowerCase(),
                                request.password()
                        )
                );

        User user =
                userRepository
                        .findByEmail(
                                authentication.getName()
                        )
                        .orElseThrow(
                                () -> new IllegalArgumentException(
                                        "User not found"
                                )
                        );

        String token =
                jwtService.generateToken(user);

        return buildAuthResponse(
                user,
                token
        );
    }

    private AuthResponse buildAuthResponse(
            User user,
            String token) {

        return new AuthResponse(
                token,
                "Bearer",
                user.getId(),
                user.getFirstName(),
                user.getLastName(),
                user.getEmail(),
                user.getRole().name()
        );
    }
}