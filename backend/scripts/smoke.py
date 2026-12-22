"""
Prova rápida com a Loja de pé, o PostgreSQL e o RabbitMQ de verdade.
Um pedido vira mensagem, a resposta da Oficina confirma o pedido,
e uma mensagem estragada termina na fila de erros depois de três tentativas.
"""
import json
import time
import urllib.error
import urllib.request
import uuid

import pika

API = "http://localhost:3003"
CUSTOMER = {"name": "Bia Rocha", "email": "bia@email.com", "cep": "30110-000", "address": "Rua A, 10", "city": "Belo Horizonte", "payment": "pix"}


def until(what, test, seconds=60):
    for _ in range(seconds * 2):
        try:
            if test():
                return print("ok:", what)
        except (urllib.error.URLError, ConnectionError):
            pass
        time.sleep(0.5)
    raise SystemExit(f"não aconteceu: {what}")


def call(path, method="GET", body=None):
    request = urllib.request.Request(API + path, method=method, headers={"Content-Type": "application/json"}, data=json.dumps(body).encode() if body else None)
    with urllib.request.urlopen(request) as answer:
        return json.load(answer)


until("a Loja subiu", lambda: call("/actuator/health/readiness")["status"] == "UP")

channel = pika.BlockingConnection(pika.ConnectionParameters("localhost")).channel()
spy = channel.queue_declare("", exclusive=True).method.queue
until("a Loja declarou as filas", lambda: channel.queue_declare("store.inbox", passive=True))
channel.queue_bind(spy, "garage.events", "order.*")
received = []


def publish(kind, data):
    channel.basic_publish("garage.events", kind, json.dumps({
        "specversion": "1.0", "id": str(uuid.uuid4()), "source": "/garagem/workshop", "type": kind,
        "time": "2026-12-22T15:00:00.000Z", "datacontenttype": "application/json", "correlationid": "prova", "data": data}))


def arrived(kind):
    frame, _, body = channel.basic_get(spy, auto_ack=True)
    if frame is not None:
        received.append(json.loads(body))
    return any(message["type"] == kind for message in received)


order = call("/orders", "POST", {"items": [{"sku": "BRK-PAD", "quantity": 2}], "couponCode": "coruja10", "customer": CUSTOMER})
assert (order["status"], order["totalCents"]) == ("PENDING", 39582), order
until("o pedido virou mensagem", lambda: arrived("order.created"))

publish("stock.reserved", {"orderId": order["id"], "items": [{"sku": "BRK-PAD", "quantity": 2}]})
until("a resposta confirmou o pedido", lambda: call(f"/orders/{order['id']}")["status"] == "CONFIRMED")
publish("stock.changed", {"items": [{"sku": "BRK-PAD", "available": 4}]})
until("a vitrine mostra o estoque novo", lambda: next(p for p in call("/products") if p["sku"] == "BRK-PAD")["available"] == 4)

publish("stock.reserved", {"orderId": "estragado"})
until("a mensagem estragada foi para a fila de erros",
      lambda: channel.queue_declare("store.dead", passive=True).method.message_count == 1)
print("Tudo certo.")
