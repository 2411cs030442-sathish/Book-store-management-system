package com.example.demo.supplier;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import java.util.List;

@RestController @RequestMapping("/api/suppliers") @RequiredArgsConstructor
public class SupplierController {
    private final SupplierRepository repository;
    @GetMapping public List<Supplier> all() { return repository.findAll(); }
    @PostMapping @ResponseStatus(HttpStatus.CREATED) public Supplier create(@Valid @RequestBody SupplierRequest request) {
        return repository.save(Supplier.builder().name(request.name()).contactName(request.contactName()).phone(request.phone()).email(request.email()).build());
    }
    @DeleteMapping("/{id}") @ResponseStatus(HttpStatus.NO_CONTENT) public void delete(@PathVariable Long id) { repository.deleteById(id); }
    public record SupplierRequest(@NotBlank String name, String contactName, String phone, @Email String email) { }
}
