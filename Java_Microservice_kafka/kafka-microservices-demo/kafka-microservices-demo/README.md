# Kafka + Spring Boot Microservices Demo

order-service (8081, producer) --> Kafka topic `order-events` --> notification-service (8082, consumer)

## Requirements
- JDK 17+  (java -version)
- Maven 3.8+  (mvn -version)
- Docker Desktop (for Kafka)

## Run
1. Start Kafka (from this folder):
       docker compose up -d
2. Terminal A - consumer:
       cd notification-service
       mvn spring-boot:run
3. Terminal B - producer:
       cd order-service
       mvn spring-boot:run
4. Terminal C - place an order:
       curl -X POST http://localhost:8081/orders -H "Content-Type: application/json" -d '{"product":"Laptop","quantity":2}'

Windows CMD (single line, escaped quotes):
       curl -X POST http://localhost:8081/orders -H "Content-Type: application/json" -d "{\"product\":\"Laptop\",\"quantity\":2}"

## Verify
Producer log:  Sent <id> to partition 1 offset 0
Consumer log:  Notification: order <id> for 2 x Laptop (partition 1, offset 0)

Inspect Kafka:
    docker exec -it kafka /opt/kafka/bin/kafka-topics.sh --describe --topic order-events --bootstrap-server localhost:9092
    docker exec -it kafka /opt/kafka/bin/kafka-console-consumer.sh --topic order-events --from-beginning --bootstrap-server localhost:9092

## Stop
Ctrl+C in each terminal, then: docker compose down
