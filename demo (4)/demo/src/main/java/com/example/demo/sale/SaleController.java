package com.example.demo.sale;

import com.example.demo.book.Book;
import com.example.demo.book.BookRepository;
import jakarta.transaction.Transactional;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

@RestController @RequestMapping("/api/sales") @RequiredArgsConstructor
public class SaleController {
 private final SaleRepository saleRepository; private final BookRepository bookRepository;
 @GetMapping public List<Sale> all() { return saleRepository.findAll().stream().sorted((a,b)->b.getSoldAt().compareTo(a.getSoldAt())).toList(); }
 @PostMapping @ResponseStatus(HttpStatus.CREATED) @Transactional public Sale create(@Valid @RequestBody SaleRequest request) {
  Sale sale = Sale.builder().customerName(request.customerName()).customerEmail(request.customerEmail()).soldAt(LocalDateTime.now()).totalAmount(BigDecimal.ZERO).build();
  BigDecimal total = BigDecimal.ZERO;
  for (LineRequest line : request.items()) {
   Book book = bookRepository.findById(line.bookId()).orElseThrow(() -> new IllegalArgumentException("Book not found: " + line.bookId()));
   if (book.getStockQuantity() < line.quantity()) throw new IllegalArgumentException("Not enough stock for " + book.getTitle());
   book.setStockQuantity(book.getStockQuantity() - line.quantity());
   sale.getItems().add(SaleItem.builder().sale(sale).book(book).quantity(line.quantity()).unitPrice(book.getPrice()).build());
   total = total.add(book.getPrice().multiply(BigDecimal.valueOf(line.quantity())));
  }
  sale.setTotalAmount(total); return saleRepository.save(sale);
 }
 @DeleteMapping("/{id}") @ResponseStatus(HttpStatus.NO_CONTENT) @Transactional public void delete(@PathVariable Long id) {
  Sale sale = saleRepository.findById(id).orElseThrow(() -> new IllegalArgumentException("Sale not found"));
  for (SaleItem item : sale.getItems()) {
   Book book = item.getBook();
   book.setStockQuantity(book.getStockQuantity() + item.getQuantity());
  }
  saleRepository.delete(sale);
 }
 public record SaleRequest(String customerName, @Email String customerEmail, @NotEmpty List<@Valid LineRequest> items) { }
 public record LineRequest(@NotNull Long bookId, @NotNull @Min(1) Integer quantity) { }
}
