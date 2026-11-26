-- V4: Add approval_status to task_used_parts for Inventory Manager part approval workflow
ALTER TABLE task_used_parts
    ADD COLUMN approval_status VARCHAR(20) NOT NULL DEFAULT 'APPROVED';
