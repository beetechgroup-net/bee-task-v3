package net.beetechgroup.beetask.interfaceadapters.controllers.taskcustomfield;

import net.beetechgroup.beetask.entities.task.TaskCustomFieldType;

public record TaskCustomFieldResponse(
        Long id,
        Long organizationId,
        String name,
        TaskCustomFieldType fieldType,
        int position,
        String icon
) {}
