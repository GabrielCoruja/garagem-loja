package com.gabriel.store.repository;

import com.gabriel.store.entity.Product;
import org.springframework.data.jpa.repository.JpaRepository;

/**
 * Acesso ao catálogo.
 */
public interface ProductRepository extends JpaRepository<Product, String> {

}
