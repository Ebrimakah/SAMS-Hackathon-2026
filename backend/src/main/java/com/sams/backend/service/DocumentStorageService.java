package com.sams.backend.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardOpenOption;
import java.util.Locale;
import java.util.Set;
import java.util.UUID;

@Service
public class DocumentStorageService {

    private static final long MAX_FILE_SIZE = 10L * 1024 * 1024;
    private static final Set<String> ALLOWED_EXTENSIONS = Set.of("pdf", "doc", "docx");

    private final Path storageDirectory;

    public DocumentStorageService(
            @Value("${app.documents.directory:./uploads}") String directory) {
        this.storageDirectory = Path.of(directory).toAbsolutePath().normalize();
    }

    public StoredDocument store(MultipartFile file) {
        if (file == null || file.isEmpty()) return null;
        if (file.getSize() > MAX_FILE_SIZE) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Documents must be 10 MB or smaller.");
        }

        String originalName = safeOriginalName(file.getOriginalFilename());
        String extension = extensionOf(originalName);
        if (!ALLOWED_EXTENSIONS.contains(extension)) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Only PDF, DOC, and DOCX files are supported.");
        }

        try {
            byte[] content = file.getBytes();
            if (!hasExpectedSignature(extension, content)) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST, "The uploaded file content does not match its file type.");
            }

            String key = UUID.randomUUID() + "." + extension;
            Files.createDirectories(storageDirectory);
            Path target = storageDirectory.resolve(key).normalize();
            if (!target.startsWith(storageDirectory)) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid document name.");
            }
            Files.write(target, content, StandardOpenOption.CREATE_NEW);
            return new StoredDocument(key, originalName, mediaType(extension));
        } catch (IOException exception) {
            throw new ResponseStatusException(
                    HttpStatus.INTERNAL_SERVER_ERROR, "Unable to store the uploaded document.", exception);
        }
    }

    public Resource load(String key) {
        if (key == null || !key.matches("[0-9a-fA-F-]{36}\\.(pdf|doc|docx)")) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Document not found.");
        }

        Path path = storageDirectory.resolve(key).normalize();
        if (!path.startsWith(storageDirectory) || !Files.isRegularFile(path)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Document not found.");
        }
        return new FileSystemResource(path);
    }

    public void delete(String key) {
        if (key == null || !key.matches("[0-9a-fA-F-]{36}\\.(pdf|doc|docx)")) return;
        try {
            Files.deleteIfExists(storageDirectory.resolve(key).normalize());
        } catch (IOException exception) {
            throw new ResponseStatusException(
                    HttpStatus.INTERNAL_SERVER_ERROR, "Unable to remove the uploaded document.", exception);
        }
    }

    public String mediaTypeFor(String key) {
        return mediaType(extensionOf(key));
    }

    private static String safeOriginalName(String originalName) {
        if (originalName == null || originalName.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "A document filename is required.");
        }
        String basename = originalName.replace('\\', '/');
        basename = basename.substring(basename.lastIndexOf('/') + 1);
        if (basename.length() > 180) basename = basename.substring(basename.length() - 180);
        return basename;
    }

    private static String extensionOf(String name) {
        int dot = name.lastIndexOf('.');
        return dot < 0 ? "" : name.substring(dot + 1).toLowerCase(Locale.ROOT);
    }

    private static boolean hasExpectedSignature(String extension, byte[] bytes) {
        if (bytes.length < 4) return false;
        return switch (extension) {
            case "pdf" -> bytes.length >= 5
                    && bytes[0] == '%' && bytes[1] == 'P'
                    && bytes[2] == 'D' && bytes[3] == 'F' && bytes[4] == '-';
            case "doc" -> (bytes[0] & 0xff) == 0xd0
                    && (bytes[1] & 0xff) == 0xcf
                    && (bytes[2] & 0xff) == 0x11
                    && (bytes[3] & 0xff) == 0xe0;
            case "docx" -> bytes[0] == 'P' && bytes[1] == 'K'
                    && bytes[2] == 3 && bytes[3] == 4;
            default -> false;
        };
    }

    private static String mediaType(String extension) {
        return switch (extension.toLowerCase(Locale.ROOT)) {
            case "pdf" -> "application/pdf";
            case "doc" -> "application/msword";
            case "docx" -> "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
            default -> "application/octet-stream";
        };
    }

    public record StoredDocument(String key, String originalName, String mediaType) {
    }
}
