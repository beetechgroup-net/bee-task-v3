package net.beetechgroup.beetask.usecase.task.create;

import java.util.Objects;
import net.beetechgroup.beetask.entities.task.Task;
import net.beetechgroup.beetask.entities.task.TaskHistoryItem;

public class CreateTaskMapper {
    public static CreateTaskOutput toCreateTaskOutput(Task task) {
        return new CreateTaskOutput(
                task.getId(),
                task.getTitle(),
                task.getDescription(),
                task.getStatus(),
                Objects.nonNull(task.getProject())
                        ? new CreateTaskOutput.ProjectOutput(task.getProject().getId(), task.getProject().getName())
                        : null,
                Objects.nonNull(task.getCategory())
                        ? new CreateTaskOutput.CategoryOutput(
                                task.getCategory().getId(),
                                task.getCategory().getName(),
                                task.getCategory().getColor(),
                                task.getCategory().getIcon())
                        : null,
                Objects.nonNull(task.getUser())
                        ? new CreateTaskOutput.UserOutput(
                                task.getUser().getId(),
                                task.getUser().getName(),
                                task.getUser().getEmail(),
                                getPhotoUrl(task.getUser().getName(), task.getUser().getPhoto()))
                        : null,
                Objects.nonNull(task.getCreatedBy())
                        ? new CreateTaskOutput.UserOutput(
                                task.getCreatedBy().getId(),
                                task.getCreatedBy().getName(),
                                task.getCreatedBy().getEmail(),
                                getPhotoUrl(task.getCreatedBy().getName(), task.getCreatedBy().getPhoto()))
                        : null,
                task.getFinishedAt(),
                task.getHistory().stream().map(CreateTaskMapper::toTaskHistoryItemOutput).toList(),
                task.getExternalUrl(),
                task.getCustomFields());
    }

    private static String getPhotoUrl(String name, String photo) {
        return (Objects.nonNull(photo) && !photo.isBlank()) ? photo : null;
    }

    public static TaskHistoryItemOutput toTaskHistoryItemOutput(TaskHistoryItem taskHistoryItem) {
        return new TaskHistoryItemOutput(
                taskHistoryItem.getId(),
                taskHistoryItem.getStartAt(),
                taskHistoryItem.getEndAt(),
                taskHistoryItem.getElapsedSeconds());
    }
}
