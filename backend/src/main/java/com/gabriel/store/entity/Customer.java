package com.gabriel.store.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;

/**
 * Quem compra e onde entregar.
 *
 * @param name    nome
 * @param email   e-mail
 * @param cep     CEP
 * @param address rua e número
 * @param city    cidade
 * @param payment forma de pagamento
 */
@Embeddable
public record Customer(
    @Column(name = "customer_name", nullable = false) String name,
    @Column(name = "customer_email", nullable = false) String email,
    @Column(name = "customer_cep", nullable = false, length = 9) String cep,
    @Column(name = "customer_address", nullable = false) String address,
    @Column(name = "customer_city", nullable = false) String city,
    @Column(name = "payment", nullable = false, length = 10) String payment
) {

}
