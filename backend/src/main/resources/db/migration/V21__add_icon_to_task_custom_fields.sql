-- Add optional icon identifier (lucide-react icon name) to custom field definitions
ALTER TABLE organization_task_fields ADD COLUMN icon VARCHAR(64);
