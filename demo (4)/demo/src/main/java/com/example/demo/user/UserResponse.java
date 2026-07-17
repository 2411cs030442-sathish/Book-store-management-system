package com.example.demo.user;

public record UserResponse(Long id, String displayName, String email, Role role, boolean active) {
    public static UserResponse from(AppUser user) {
        return new UserResponse(user.getId(), user.getDisplayName(), user.getEmail(), user.getRole(), user.isActive());
    }
}
