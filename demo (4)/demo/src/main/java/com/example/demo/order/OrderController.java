package com.example.demo.order;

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
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

@RestController
@RequestMapping("/api/orders")
@RequiredArgsConstructor
public class OrderController {
    private final BookOrderRepository orderRepository;
    private final BookRepository bookRepository;

    @GetMapping
    public List<BookOrder> all() {
        return orderRepository.findAll().stream()
                .sorted((first, second) -> second.getOrderedAt().compareTo(first.getOrderedAt()))
                .toList();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    public BookOrder checkout(@Valid @RequestBody CheckoutRequest request) {
        BookOrder order = BookOrder.builder().customerName(request.customerName()).customerEmail(request.customerEmail())
                .orderedAt(LocalDateTime.now()).totalAmount(BigDecimal.ZERO).status(OrderStatus.PENDING).build();
        BigDecimal total = BigDecimal.ZERO;
        for (LineRequest line : request.items()) {
            Book book = bookRepository.findById(line.bookId()).orElseThrow(() -> new IllegalArgumentException("Book not found"));
            if (book.getStockQuantity() < line.quantity()) throw new IllegalArgumentException("Not enough stock for " + book.getTitle());
            book.setStockQuantity(book.getStockQuantity() - line.quantity());
            order.getItems().add(OrderItem.builder().order(order).book(book).quantity(line.quantity()).unitPrice(book.getPrice()).build());
            total = total.add(book.getPrice().multiply(BigDecimal.valueOf(line.quantity())));
        }
        order.setTotalAmount(total);
        return orderRepository.save(order);
    }

    @PutMapping("/{id}/status")
    @Transactional
    public BookOrder updateStatus(@PathVariable Long id, @Valid @RequestBody StatusRequest request) {
        BookOrder order = find(id);
        if (request.status() == OrderStatus.CANCELLED) return cancelOrder(order);
        if (order.getStatus() == OrderStatus.CANCELLED) throw new IllegalArgumentException("Cancelled orders cannot be updated");
        order.setStatus(request.status());
        return orderRepository.save(order);
    }

    @PostMapping("/{id}/cancel")
    @Transactional
    public BookOrder cancel(@PathVariable Long id) {
        return cancelOrder(find(id));
    }

    private BookOrder cancelOrder(BookOrder order) {
        if (order.getStatus() == OrderStatus.CANCELLED) throw new IllegalArgumentException("Order is already cancelled");
        for (OrderItem item : order.getItems()) {
            Book book = item.getBook();
            book.setStockQuantity(book.getStockQuantity() + item.getQuantity());
        }
        order.setStatus(OrderStatus.CANCELLED);
        return orderRepository.save(order);
    }

    private BookOrder find(Long id) {
        return orderRepository.findById(id).orElseThrow(() -> new IllegalArgumentException("Order not found"));
    }

    public record CheckoutRequest(String customerName, @Email String customerEmail, @NotEmpty List<@Valid LineRequest> items) { }
    public record LineRequest(@NotNull Long bookId, @NotNull @Min(1) Integer quantity) { }
    public record StatusRequest(@NotNull OrderStatus status) { }
}
