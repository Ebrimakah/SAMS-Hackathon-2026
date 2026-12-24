package com.sams.backend.security;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.web.server.ResponseStatusException;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class LoginSecurityIntegrationTests {

    @Autowired
    private MockMvc mockMvc;

    @Test
    void unauthenticatedLoginReachesAuthenticationController() throws Exception {
        MvcResult result = mockMvc.perform(post("/api/users/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(loginJson("unknown@example.invalid", "non-secret-probe-value")))
                .andExpect(status().isUnauthorized())
                .andReturn();
        ResponseStatusException loginFailure =
                (ResponseStatusException) result.getResolvedException();
        assertEquals("Invalid email or password.", loginFailure.getReason());
        assertNull(result.getResponse().getHeader(HttpHeaders.WWW_AUTHENTICATE),
                "Login responses must not use the protected-resource Bearer challenge.");
    }

    @Test
    void protectedUserEndpointStillRequiresJwt() throws Exception {
        mockMvc.perform(get("/api/users"))
                .andExpect(status().isUnauthorized())
                .andExpect(result -> {
                    String challenge = result.getResponse()
                            .getHeader(HttpHeaders.WWW_AUTHENTICATE);
                    assertTrue(challenge != null && challenge.startsWith("Bearer"));
                });
    }

    private static String loginJson(String email, String password) {
        return String.format(
                "{\"email\":\"%s\",\"password\":\"%s\"}", email, password);
    }
}
