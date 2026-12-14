package net.beetechgroup.beetask.frameworks.persistence.repository;

import io.quarkus.hibernate.orm.panache.PanacheRepository;
import jakarta.enterprise.context.ApplicationScoped;
import java.util.List;
import java.util.Optional;
import net.beetechgroup.beetask.frameworks.persistence.entities.TaskCustomFieldEntity;

@ApplicationScoped
public class TaskCustomFieldPanacheRepository implements PanacheRepository<TaskCustomFieldEntity> {

    public List<TaskCustomFieldEntity> findByOrganizationId(Long organizationId) {
        return list("organization.id = ?1 ORDER BY position ASC, id ASC", organizationId);
    }

    public Optional<TaskCustomFieldEntity> findByIdAndOrganizationId(Long id, Long organizationId) {
        return find("id = ?1 AND organization.id = ?2", id, organizationId).firstResultOptional();
    }

    public boolean existsByNameAndOrganizationId(String name, Long organizationId, Long excludeId) {
        if (excludeId != null) {
            return count("lower(name) = ?1 AND organization.id = ?2 AND id <> ?3",
                    name.trim().toLowerCase(), organizationId, excludeId) > 0;
        }
        return count("lower(name) = ?1 AND organization.id = ?2",
                name.trim().toLowerCase(), organizationId) > 0;
    }
}
