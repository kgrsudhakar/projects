package com.example.order.controller;

import com.example.order.model.OrderEvent;
import com.example.order.service.OrderProducer;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/orders")
public class OrderController {

    private final OrderProducer producer;

    public OrderController(OrderProducer producer) {
        this.producer = producer;
    }

    @PostMapping
    public String placeOrder(@RequestBody OrderRequest request) {
        String orderId = UUID.randomUUID().toString();
        producer.sendOrder(new OrderEvent(orderId, request.product(), request.quantity()));
        return "Order placed: " + orderId;
    }

    public record OrderRequest(String product, int quantity) {}
}
