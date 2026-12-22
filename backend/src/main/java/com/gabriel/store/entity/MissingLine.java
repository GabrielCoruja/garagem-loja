package com.gabriel.store.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;

/**
 * Peça que a Oficina não tinha.
 *
 * @param sku       código
 * @param name      nome
 * @param requested quantas foram pedidas
 * @param available quantas existiam
 */
@Embeddable
public record MissingLine(
    @Column(nullable = false, length = 12) String sku,
    @Column(nullable = false) String name,
    @Column(nullable = false) int requested,
    @Column(nullable = false) int available
) {

}
