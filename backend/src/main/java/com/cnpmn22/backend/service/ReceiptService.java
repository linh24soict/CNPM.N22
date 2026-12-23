package com.cnpmn22.backend.service;

import com.cnpmn22.backend.repository.ReceiptRepository;
import com.cnpmn22.backend.repository.ReceiptRepository.Allocation;
import com.cnpmn22.backend.repository.ReceiptRepository.Receipt;
import com.cnpmn22.backend.repository.ReceiptRepository.Filters;
import com.fasterxml.jackson.annotation.JsonUnwrapped;
import com.cnpmn22.backend.service.PropertyService.Pagination;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.pdmodel.PDPage;
import org.apache.pdfbox.pdmodel.PDPageContentStream;
import org.apache.pdfbox.pdmodel.common.PDRectangle;
import org.apache.pdfbox.pdmodel.font.PDType0Font;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class ReceiptService {
    private static final int FONT_SIZE = 12;
    public record Details(Receipt receipt, List<Allocation> allocations) {}
    public record ListItem(@JsonUnwrapped Receipt receipt, List<Allocation> allocations) {}
    public record ReceiptPage(List<ListItem> items, Pagination pagination, BigDecimal totalReceivedAmount) {}

    private final ReceiptRepository receipts;

    public ReceiptService(ReceiptRepository receipts) {
        this.receipts = receipts;
    }

    @Transactional(readOnly = true)
    public ReceiptPage list(Long accountId, Long apartmentId, Long periodId, String keyword, int page, int size) {
        if (apartmentId != null && !receipts.apartmentVisible(apartmentId, accountId)) throw inaccessible(accountId);
        var filters = new Filters(accountId, apartmentId, periodId, keyword.strip());
        var totals = receipts.totals(filters);
        var headers = receipts.list(filters, size, (page - 1) * size);
        var allocations = receipts.allocations(headers.stream().map(Receipt::paymentId).toList());
        var items = headers.stream().map(header -> new ListItem(header,
                allocations.getOrDefault(header.paymentId(), List.of()))).toList();
        return new ReceiptPage(items, new Pagination(page, size, totals.count(), (totals.count() + size - 1) / size),
                totals.receivedAmount());
    }

    @Transactional(readOnly = true)
    public Details details(String number, Long accountId) {
        Receipt receipt = receipts.find(number, accountId).orElseThrow(() -> inaccessible(accountId));
        return new Details(receipt, receipts.allocations(List.of(receipt.paymentId())).getOrDefault(receipt.paymentId(), List.of()));
    }

    public byte[] pdf(Details details) {
        Receipt r = details.receipt();
        List<String> lines = new ArrayList<>(List.of(
                "BlueMoon — Biên nhận thanh toán",
                "Số biên nhận: " + r.receiptNumber(),
                "Căn hộ: " + r.apartmentCode() + " • " + r.buildingName(),
                "Số tiền thực nhận: " + r.receivedAmount().toPlainString() + " VND",
                "Nguồn giao dịch: " + r.source(),
                "Mã giao dịch: " + (r.externalReference() == null ? r.paymentId() : r.externalReference()),
                "Tiếp nhận: " + r.receivedAt(),
                "Xác nhận: " + r.confirmedAt() + " • " + r.confirmedBy(),
                "Phát hành: " + r.issuedAt(), "", "Các khoản đã phân bổ"));
        if (r.householdHeadName() != null) {
            lines.add(3, "Chủ hộ: " + r.householdHeadName());
        }
        for (Allocation allocation : details.allocations()) {
            lines.add(allocation.periodCode() + " — " + allocation.feeName() + " — "
                    + allocation.amount().toPlainString() + " VND");
        }
        try (PDDocument document = new PDDocument();
                InputStream input = ReceiptService.class.getResourceAsStream("/fonts/DejaVuSans.ttf");
                var output = new ByteArrayOutputStream()) {
            if (input == null) throw new IOException("Receipt font unavailable");
            PDType0Font font = PDType0Font.load(document, input);
            List<String> wrapped = new ArrayList<>();
            for (String line : lines) wrapped.addAll(wrap(line, font));
            for (int start = 0; start < wrapped.size(); start += 44) {
                var page = new PDPage(PDRectangle.A4);
                document.addPage(page);
                try (var content = new PDPageContentStream(document, page)) {
                    content.beginText();
                    content.setFont(font, FONT_SIZE);
                    content.setLeading(16);
                    content.newLineAtOffset(50, 790);
                    for (String line : wrapped.subList(start, Math.min(start + 44, wrapped.size()))) {
                        content.showText(line);
                        content.newLine();
                    }
                    content.endText();
                }
            }
            document.save(output);
            return output.toByteArray();
        } catch (IOException ex) {
            throw new IllegalStateException("Unable to generate receipt PDF", ex);
        }
    }

    private static List<String> wrap(String value, PDType0Font font) throws IOException {
        var lines = new ArrayList<String>();
        var line = new StringBuilder();
        float width = 0;
        for (int point : value.codePoints().toArray()) {
            String glyph = Character.isISOControl(point) ? " " : Character.toString(point);
            float advance;
            try {
                advance = font.getStringWidth(glyph) * FONT_SIZE / 1000;
            } catch (IllegalArgumentException unsupportedGlyph) {
                glyph = "?";
                advance = font.getStringWidth(glyph) * FONT_SIZE / 1000;
            }
            if (width + advance > 495) {
                lines.add(line.toString());
                line.setLength(0);
                width = 0;
            }
            line.append(glyph);
            width += advance;
        }
        lines.add(line.toString());
        return lines;
    }

    private static ResponseStatusException inaccessible(Long accountId) {
        return accountId == null ? new ResponseStatusException(HttpStatus.NOT_FOUND, "Record not found")
                : new ResponseStatusException(HttpStatus.FORBIDDEN, "Apartment access denied");
    }
}
