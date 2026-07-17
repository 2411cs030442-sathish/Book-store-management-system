package com.example.demo.book;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
@RequiredArgsConstructor
public class BookService {

    private final BookRepository bookRepository;

    public List<Book> getAll(String search) {
        if (search == null || search.isBlank()) {
            return bookRepository.findAll();
        }
        return bookRepository.findByTitleContainingIgnoreCaseOrAuthorContainingIgnoreCase(search, search);
    }

    public Book getById(Long id) {
        return bookRepository.findById(id)
                .orElseThrow(() -> new BookNotFoundException(id));
    }

    public Book create(BookRequest request) {
        return bookRepository.save(toBook(request));
    }

    public Book update(Long id, BookRequest request) {
        Book book = getById(id);
        updateFields(book, request);
        return bookRepository.save(book);
    }

    public Book updateStock(Long id, StockUpdateRequest request) {
        Book book = getById(id);
        book.setStockQuantity(request.stockQuantity());
        return bookRepository.save(book);
    }

    public void delete(Long id) {
        bookRepository.delete(getById(id));
    }

    private Book toBook(BookRequest request) {
        return Book.builder()
                .title(request.title().trim())
                .author(request.author().trim())
                .price(request.price())
                .stockQuantity(request.stockQuantity())
                .category(trim(request.category()))
                .isbn(trim(request.isbn()))
                .publisher(trim(request.publisher()))
                .coverImageUrl(trim(request.coverImageUrl()))
                .supplier(trim(request.supplier()))
                .build();
    }

    private void updateFields(Book book, BookRequest request) {
        book.setTitle(request.title().trim());
        book.setAuthor(request.author().trim());
        book.setPrice(request.price());
        book.setStockQuantity(request.stockQuantity());
        book.setCategory(trim(request.category()));
        book.setIsbn(trim(request.isbn()));
        book.setPublisher(trim(request.publisher()));
        book.setCoverImageUrl(trim(request.coverImageUrl()));
        book.setSupplier(trim(request.supplier()));
    }

    private String trim(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}
