package com.devhub.auth;

import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Date;

import javax.crypto.SecretKey;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.io.Decoders;
import io.jsonwebtoken.security.Keys;

@Service
public class JwtService {
	private final SecretKey key;
	private final long expirationMillis;

	public JwtService(
			@Value("${devhub.jwt.secret}") String secret,
			@Value("${devhub.jwt.expiration}") long expirationMillis) {
		byte[] secretBytes = secret.startsWith("base64:")
				? Decoders.BASE64.decode(secret.substring(7))
				: secret.getBytes(StandardCharsets.UTF_8);
		this.key = Keys.hmacShaKeyFor(secretBytes);
		this.expirationMillis = expirationMillis;
	}

	public String createToken(AppUser user) {
		Instant now = Instant.now();
		return Jwts.builder()
				.subject(user.getEmail())
				.issuedAt(Date.from(now))
				.expiration(Date.from(now.plusMillis(expirationMillis)))
				.signWith(key)
				.compact();
	}

	public String getSubject(String token) {
		return Jwts.parser()
				.verifyWith(key)
				.build()
				.parseSignedClaims(token)
				.getPayload()
				.getSubject();
	}
}
