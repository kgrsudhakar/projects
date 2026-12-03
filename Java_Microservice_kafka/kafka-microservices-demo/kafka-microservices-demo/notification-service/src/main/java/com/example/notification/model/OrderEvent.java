package com.example.notification.model;

public record OrderEvent(String orderId, String product, int quantity) {}
