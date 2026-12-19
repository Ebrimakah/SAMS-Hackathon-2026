package com.sams.backend.security;

import com.sams.backend.model.User;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.stereotype.Service;

import java.time.Instant;

@Service
public class JwtTokenService {

    private final JwtEncoder jwtEncoder;
    private final long lifetimeMinutes;

    public JwtTokenService(
            JwtEncoder jwtEncoder,
            @Value("${app.jwt.lifetime-minutes}") long lifetimeMinutes) {
        this.jwtEncoder = jwtEncoder;
        this.lifetimeMinutes = lifetimeMinutes;
    }

    public String issue(User user) {
        Instant now = Instant.now();
        JwtClaimsSet claims = JwtClaimsSet.builder()
                .issuer("sams")
                .issuedAt(now)
                .expiresAt(now.plusSeconds(lifetimeMinutes * 60))
                .subject(user.getEmail())
                .claim("role", UserRole.from(user.getRole()).name())
                .build();

        return jwtEncoder.encode(
                JwtEncoderParameters.from(
                        org.springframework.security.oauth2.jwt.JwsHeader
                                .with(MacAlgorithm.HS256)
                                .build(),
                        claims
                )
        ).getTokenValue();
    }
}
