package com.example.demo.book;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;

public record BookRequest(
        @NotBlank @Size(max = 150) String title,
        @NotBlank @Size(max = 100) String author,
        @NotNull @DecimalMin(value = "0.01") BigDecimal price,
        @NotNull @Min(0) Integer stockQuantity,
        @Size(max = 60) String category,
        @Size(max = 30) String isbn,
        @Size(max = 100) String publisher,
        @Size(max = 500) String coverImageUrl,
        @Size(max = 100) String supplier
) {
}
