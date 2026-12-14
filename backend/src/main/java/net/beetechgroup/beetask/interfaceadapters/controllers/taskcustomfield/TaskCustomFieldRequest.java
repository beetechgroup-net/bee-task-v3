package net.beetechgroup.beetask.interfaceadapters.controllers.taskcustomfield;

import net.beetechgroup.beetask.entities.task.TaskCustomFieldType;

public record TaskCustomFieldRequest(
        String name,
        TaskCustomFieldType fieldType,
        Integer position,
        String icon
) {}
