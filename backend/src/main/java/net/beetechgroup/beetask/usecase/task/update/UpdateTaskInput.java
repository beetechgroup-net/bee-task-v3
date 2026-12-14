package net.beetechgroup.beetask.usecase.task.update;

import java.util.List;
import java.util.Map;

public record UpdateTaskInput(
        Long id,
        String title,
        String description,
        String status,
        Long statusId,
        Long organizationId,
        Long projectId,
        Long categoryId,
        Long assigneeUserId,
        String userEmail,
        List<TaskHistoryItemInput> history,
        String externalUrl,
        Map<String, Object> customFields) {
}
