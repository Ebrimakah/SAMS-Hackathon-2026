package com.sams.backend.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public class StatusUpdateRequest {

    @NotBlank
    private String status;

    @Size(max = 4000)
    private String feedback;

    @Size(max = 2000)
    private String forwardingReason;

    public StatusUpdateRequest() {
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }

    public String getFeedback() {
        return feedback;
    }

    public void setFeedback(String feedback) {
        this.feedback = feedback;
    }

    public String getForwardingReason() {
        return forwardingReason;
    }

    public void setForwardingReason(String forwardingReason) {
        this.forwardingReason = forwardingReason;
    }
}