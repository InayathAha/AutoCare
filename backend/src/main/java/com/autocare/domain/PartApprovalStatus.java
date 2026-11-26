package com.autocare.domain;

/**
 * Represents the approval lifecycle of a spare part requested for a service task.
 * Parts start as PENDING and must be APPROVED or REJECTED by an Inventory Manager.
 */
public enum PartApprovalStatus {
    PENDING,
    APPROVED,
    REJECTED
}
