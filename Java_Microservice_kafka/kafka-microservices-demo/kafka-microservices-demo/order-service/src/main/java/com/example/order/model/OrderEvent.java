package com.example.order.model;

public record OrderEvent(String orderId, String product, int quantity) {}
