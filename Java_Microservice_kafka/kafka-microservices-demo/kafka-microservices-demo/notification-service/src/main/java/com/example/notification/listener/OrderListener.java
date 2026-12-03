package com.example.notification.listener;

import com.example.notification.model.OrderEvent;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.kafka.support.KafkaHeaders;
import org.springframework.messaging.handler.annotation.Header;
import org.springframework.stereotype.Component;

@Component
public class OrderListener {

    private static final Logger log = LoggerFactory.getLogger(OrderListener.class);

    @KafkaListener(topics = "order-events", groupId = "notification-group")
    public void handleOrder(OrderEvent event,
                            @Header(KafkaHeaders.RECEIVED_PARTITION) int partition,
                            @Header(KafkaHeaders.OFFSET) long offset) {
        log.info("Notification: order {} for {} x {} (partition {}, offset {})",
                event.orderId(), event.quantity(), event.product(), partition, offset);
        // real app: send email / SMS / push here
    }
}
