package com.sams.backend.service;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.web.server.ResponseStatusException;

import java.nio.file.Files;
import java.nio.file.Path;

import static org.junit.jupiter.api.Assertions.*;

class DocumentStorageServiceTests {

    @TempDir
    Path temporaryDirectory;

    @Test
    void storesPdfWithGeneratedReferenceAndNoUserControlledPath() throws Exception {
        DocumentStorageService storage = new DocumentStorageService(temporaryDirectory.toString());
        MockMultipartFile file = new MockMultipartFile(
                "file", "..\\private\\request.pdf", "application/pdf", "%PDF-test".getBytes());

        DocumentStorageService.StoredDocument stored = storage.store(file);

        assertTrue(stored.key().matches("[0-9a-fA-F-]{36}\\.pdf"));
        assertEquals("request.pdf", stored.originalName());
        assertTrue(Files.isRegularFile(temporaryDirectory.resolve(stored.key())));
        assertTrue(storage.load(stored.key()).exists());
    }

    @Test
    void rejectsFilesWhoseContentDoesNotMatchTheAllowedExtension() {
        DocumentStorageService storage = new DocumentStorageService(temporaryDirectory.toString());
        MockMultipartFile fakePdf = new MockMultipartFile(
                "file", "request.pdf", "application/pdf", "not a PDF".getBytes());

        assertThrows(ResponseStatusException.class, () -> storage.store(fakePdf));
    }
}
