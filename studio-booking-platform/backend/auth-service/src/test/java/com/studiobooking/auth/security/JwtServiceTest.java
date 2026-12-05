package com.studiobooking.auth.security;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.nio.charset.StandardCharsets;
import java.util.Date;
import java.util.List;

import com.nimbusds.jose.JWSAlgorithm;
import com.nimbusds.jose.crypto.MACVerifier;
import com.nimbusds.jwt.JWTClaimsSet;
import com.nimbusds.jwt.SignedJWT;
import com.studiobooking.auth.entity.Role;
import com.studiobooking.auth.entity.RoleName;
import com.studiobooking.auth.entity.User;
import org.junit.jupiter.api.Test;
import org.springframework.beans.BeanUtils;
import org.springframework.test.util.ReflectionTestUtils;

/** Pins the token contract the api-gateway depends on: HS256, iss, sub = user id, roles array, expiry. */
class JwtServiceTest {

    private static final String SECRET = "0123456789abcdef0123456789abcdef";
    private static final String ISSUER = "studio-booking-auth";

    private User userWithRoles(RoleName... names) {
        User user = new User();
        ReflectionTestUtils.setField(user, "id", 42L);
        for (RoleName name : names) {
            Role role = BeanUtils.instantiateClass(Role.class);
            ReflectionTestUtils.setField(role, "roleName", name);
            user.getRoles().add(role);
        }
        return user;
    }

    @Test
    void tokenMatchesTheGatewayContract() throws Exception {
        JwtService service = new JwtService(SECRET, ISSUER, 15);
        User user = userWithRoles(RoleName.OWNER, RoleName.CUSTOMER);

        SignedJWT jwt = SignedJWT.parse(service.createAccessToken(user));

        assertEquals(JWSAlgorithm.HS256, jwt.getHeader().getAlgorithm());
        assertTrue(jwt.verify(new MACVerifier(SECRET.getBytes(StandardCharsets.UTF_8))));

        JWTClaimsSet claims = jwt.getJWTClaimsSet();
        assertEquals(ISSUER, claims.getIssuer());
        assertEquals(user.getId().toString(), claims.getSubject());
        assertEquals(List.of("CUSTOMER", "OWNER"), claims.getStringListClaim("roles"));
        assertTrue(claims.getExpirationTime().after(new Date()));
        assertEquals(15 * 60, service.accessTokenTtlSeconds());
    }

    @Test
    void tokenSignedWithAnotherSecretIsRejectedByTheVerifier() throws Exception {
        JwtService service = new JwtService(SECRET, ISSUER, 15);
        SignedJWT jwt = SignedJWT.parse(service.createAccessToken(userWithRoles(RoleName.CUSTOMER)));

        byte[] otherSecret = "ffffffffffffffffffffffffffffffff".getBytes(StandardCharsets.UTF_8);
        assertFalse(jwt.verify(new MACVerifier(otherSecret)));
    }

    @Test
    void secretShorterThan32CharactersIsRefused() {
        assertThrows(IllegalStateException.class, () -> new JwtService("too-short", ISSUER, 15));
    }

}
