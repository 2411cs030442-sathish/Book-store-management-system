package com.example.demo.dashboard;
import com.example.demo.book.BookRepository;
import com.example.demo.sale.SaleRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import java.math.BigDecimal;
import java.time.LocalDate;

@RestController @RequestMapping("/api/dashboard") @RequiredArgsConstructor
public class DashboardController {
 private final BookRepository books; private final SaleRepository sales;
 @GetMapping public DashboardSummary summary() {
  var allBooks = books.findAll(); var allSales = sales.findAll();
  BigDecimal stockValue = allBooks.stream().map(b -> b.getPrice().multiply(BigDecimal.valueOf(b.getStockQuantity()))).reduce(BigDecimal.ZERO, BigDecimal::add);
  BigDecimal todayRevenue = allSales.stream().filter(s -> s.getSoldAt().toLocalDate().equals(LocalDate.now())).map(s -> s.getTotalAmount()).reduce(BigDecimal.ZERO, BigDecimal::add);
  return new DashboardSummary(allBooks.size(), allBooks.stream().filter(b -> b.getStockQuantity() < 5).count(), stockValue, todayRevenue, allSales.size());
 }
 public record DashboardSummary(long totalTitles, long lowStock, BigDecimal inventoryValue, BigDecimal todayRevenue, long totalSales) { }
}
