package net.beetechgroup.beetask.interfaceadapters.controllers.taskcustomfield;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import jakarta.persistence.EntityManager;
import jakarta.transaction.Transactional;
import jakarta.ws.rs.BadRequestException;
import jakarta.ws.rs.NotFoundException;
import java.net.URI;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;
import net.beetechgroup.beetask.entities.task.TaskCustomFieldType;
import net.beetechgroup.beetask.frameworks.persistence.entities.OrganizationEntity;
import net.beetechgroup.beetask.frameworks.persistence.entities.TaskCustomFieldEntity;
import net.beetechgroup.beetask.frameworks.persistence.repository.TaskCustomFieldPanacheRepository;
import net.beetechgroup.beetask.usecase.organization.auth.AuthorizeOrganizationMemberUseCase;

@ApplicationScoped
public class TaskCustomFieldService {

    @Inject
    TaskCustomFieldPanacheRepository fieldRepository;

    @Inject
    EntityManager entityManager;

    @Inject
    AuthorizeOrganizationMemberUseCase authorizer;

    public List<TaskCustomFieldResponse> list(String userEmail, Long orgId) {
        authorizer.execute(userEmail, orgId);
        return fieldRepository.findByOrganizationId(orgId).stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional
    public TaskCustomFieldResponse create(String userEmail, Long orgId, TaskCustomFieldRequest request) {
        authorizer.execute(userEmail, orgId);
        validateRequest(request);

        String trimmedName = request.name().trim();
        if (fieldRepository.existsByNameAndOrganizationId(trimmedName, orgId, null)) {
            throw new BadRequestException("Já existe um campo adicional com o nome '" + trimmedName + "'.");
        }

        OrganizationEntity org = entityManager.find(OrganizationEntity.class, orgId);
        if (org == null) {
            throw new NotFoundException("Organização não encontrada.");
        }

        List<TaskCustomFieldEntity> existing = fieldRepository.findByOrganizationId(orgId);
        int nextPos = request.position() != null ? request.position() : existing.size();

        TaskCustomFieldEntity entity = new TaskCustomFieldEntity();
        entity.setOrganization(org);
        entity.setName(trimmedName);
        entity.setFieldType(request.fieldType());
        entity.setPosition(nextPos);
        entity.setIcon(normalizeIcon(request.icon()));
        fieldRepository.persist(entity);
        return toResponse(entity);
    }

    @Transactional
    public TaskCustomFieldResponse update(String userEmail, Long orgId, Long fieldId, TaskCustomFieldRequest request) {
        authorizer.execute(userEmail, orgId);
        validateRequest(request);

        TaskCustomFieldEntity entity = fieldRepository.findByIdAndOrganizationId(fieldId, orgId)
                .orElseThrow(() -> new NotFoundException("Campo adicional não encontrado."));

        String trimmedName = request.name().trim();
        if (fieldRepository.existsByNameAndOrganizationId(trimmedName, orgId, fieldId)) {
            throw new BadRequestException("Já existe um campo adicional com o nome '" + trimmedName + "'.");
        }

        entity.setName(trimmedName);
        entity.setFieldType(request.fieldType());
        if (request.position() != null) {
            entity.setPosition(request.position());
        }
        entity.setIcon(normalizeIcon(request.icon()));
        return toResponse(entity);
    }

    @Transactional
    public void delete(String userEmail, Long orgId, Long fieldId) {
        authorizer.execute(userEmail, orgId);
        TaskCustomFieldEntity entity = fieldRepository.findByIdAndOrganizationId(fieldId, orgId)
                .orElseThrow(() -> new NotFoundException("Campo adicional não encontrado."));
        fieldRepository.delete(entity);
    }

    /**
     * Validates and normalizes custom field values against the organization's configured definitions.
     */
    public Map<String, Object> validateAndNormalizeValues(Long orgId, Map<String, Object> rawValues) {
        if (rawValues == null || rawValues.isEmpty() || orgId == null) {
            return new LinkedHashMap<>();
        }

        Map<String, TaskCustomFieldEntity> definitions = fieldRepository.findByOrganizationId(orgId).stream()
                .collect(Collectors.toMap(f -> String.valueOf(f.getId()), f -> f));

        Map<String, Object> normalized = new LinkedHashMap<>();
        for (Map.Entry<String, Object> entry : rawValues.entrySet()) {
            String key = entry.getKey();
            Object val = entry.getValue();
            if (val == null || (val instanceof String s && s.isBlank())) {
                continue;
            }
            TaskCustomFieldEntity def = definitions.get(key);
            if (def == null) {
                // Preserve unknown/soft-deleted keys as-is so historical values aren't silently lost
                normalized.put(key, val);
                continue;
            }
            normalized.put(key, coerceAndValidate(def, val));
        }
        return normalized;
    }

    private Object coerceAndValidate(TaskCustomFieldEntity def, Object val) {
        TaskCustomFieldType type = def.getFieldType();
        return switch (type) {
            case TEXT -> String.valueOf(val);
            case NUMBER -> {
                if (val instanceof Number n) {
                    yield n;
                }
                try {
                    String str = String.valueOf(val).trim();
                    yield str.contains(".") ? Double.parseDouble(str) : Long.parseLong(str);
                } catch (NumberFormatException e) {
                    throw new BadRequestException("O campo '" + def.getName() + "' deve ser um número válido.");
                }
            }
            case BOOLEAN -> {
                if (val instanceof Boolean b) {
                    yield b;
                }
                String str = String.valueOf(val).trim().toLowerCase();
                if ("true".equals(str) || "false".equals(str)) {
                    yield Boolean.parseBoolean(str);
                }
                throw new BadRequestException("O campo '" + def.getName() + "' deve ser verdadeiro ou falso.");
            }
            case LINK -> {
                String url = String.valueOf(val).trim();
                try {
                    URI uri = URI.create(url);
                    String scheme = uri.getScheme();
                    if (scheme == null || (!scheme.equalsIgnoreCase("http") && !scheme.equalsIgnoreCase("https"))) {
                        throw new BadRequestException("O campo '" + def.getName() + "' deve começar com http:// ou https://.");
                    }
                    yield url;
                } catch (IllegalArgumentException e) {
                    throw new BadRequestException("O campo '" + def.getName() + "' deve ser um link válido.");
                }
            }
        };
    }

    private void validateRequest(TaskCustomFieldRequest request) {
        if (request == null || request.name() == null || request.name().isBlank()) {
            throw new BadRequestException("O nome do campo adicional é obrigatório.");
        }
        if (request.name().trim().length() > 120) {
            throw new BadRequestException("O nome do campo adicional deve ter no máximo 120 caracteres.");
        }
        if (request.fieldType() == null) {
            throw new BadRequestException("O tipo do campo adicional é obrigatório.");
        }
    }

    private String normalizeIcon(String icon) {
        if (icon == null || icon.isBlank()) {
            return null;
        }
        String trimmed = icon.trim();
        return trimmed.length() > 64 ? trimmed.substring(0, 64) : trimmed;
    }

    private TaskCustomFieldResponse toResponse(TaskCustomFieldEntity entity) {
        return new TaskCustomFieldResponse(
                entity.getId(),
                entity.getOrganization().getId(),
                entity.getName(),
                entity.getFieldType(),
                entity.getPosition(),
                entity.getIcon()
        );
    }
}
