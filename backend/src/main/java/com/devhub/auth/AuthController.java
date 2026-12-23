package com.devhub.auth;

import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

@RestController
@RequestMapping("/api/auth")
public class AuthController {
	private final AppUserRepository users;
	private final PasswordEncoder passwordEncoder;
	private final JwtService jwtService;

	public AuthController(AppUserRepository users, PasswordEncoder passwordEncoder, JwtService jwtService) {
		this.users = users;
		this.passwordEncoder = passwordEncoder;
		this.jwtService = jwtService;
	}

	@PostMapping("/register")
	public AuthResponse register(@Valid @RequestBody RegisterRequest request) {
		String email = request.email().trim().toLowerCase();
		if (users.existsByEmail(email)) {
			throw new ResponseStatusException(HttpStatus.CONFLICT, "An account with this email already exists.");
		}
		AppUser user = users.save(new AppUser(
				request.name().trim(),
				email,
				passwordEncoder.encode(request.password())));
		return responseFor(user);
	}

	@PostMapping("/login")
	public AuthResponse login(@Valid @RequestBody LoginRequest request) {
		String email = request.email().trim().toLowerCase();
		AppUser user = users.findByEmail(email)
				.filter(candidate -> passwordEncoder.matches(request.password(), candidate.getPasswordHash()))
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Email or password is incorrect."));
		return responseFor(user);
	}

	@GetMapping("/me")
	public UserResponse me(org.springframework.security.core.Authentication authentication) {
		AppUser user = users.findByEmail(authentication.getName())
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED));
		return new UserResponse(user.getId(), user.getName(), user.getEmail());
	}

	private AuthResponse responseFor(AppUser user) {
		return new AuthResponse(jwtService.createToken(user), new UserResponse(user.getId(), user.getName(), user.getEmail()));
	}

	public record RegisterRequest(
			@NotBlank @Size(max = 80) String name,
			@NotBlank @Email @Size(max = 190) String email,
			@NotBlank @Size(min = 8, max = 100) String password) {
	}

	public record LoginRequest(@NotBlank @Email String email, @NotBlank String password) {
	}

	public record AuthResponse(String token, UserResponse user) {
	}

	public record UserResponse(Long id, String name, String email) {
	}
}
