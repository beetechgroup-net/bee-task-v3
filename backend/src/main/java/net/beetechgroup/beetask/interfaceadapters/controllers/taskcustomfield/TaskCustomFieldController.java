package net.beetechgroup.beetask.interfaceadapters.controllers.taskcustomfield;

import io.quarkus.security.Authenticated;
import io.quarkus.security.identity.SecurityIdentity;
import jakarta.inject.Inject;
import jakarta.ws.rs.Consumes;
import jakarta.ws.rs.DELETE;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.POST;
import jakarta.ws.rs.PUT;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.PathParam;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import java.util.List;
import org.eclipse.microprofile.openapi.annotations.Operation;
import org.eclipse.microprofile.openapi.annotations.responses.APIResponse;
import org.eclipse.microprofile.openapi.annotations.tags.Tag;

@Path("/organizations/{orgId}/task-custom-fields")
@Produces(MediaType.APPLICATION_JSON)
@Consumes(MediaType.APPLICATION_JSON)
@Authenticated
@Tag(name = "Task Custom Fields", description = "Dynamic custom field definitions per organization")
public class TaskCustomFieldController {

    @Inject
    TaskCustomFieldService service;

    @Inject
    SecurityIdentity securityIdentity;

    @GET
    @Operation(summary = "List task custom fields", description = "Lists all custom field definitions for an organization")
    @APIResponse(responseCode = "200", description = "Custom fields listed successfully")
    public List<TaskCustomFieldResponse> list(@PathParam("orgId") Long orgId) {
        String email = securityIdentity.getPrincipal().getName();
        return service.list(email, orgId);
    }

    @POST
    @Operation(summary = "Create task custom field", description = "Creates a new custom field definition for tasks")
    @APIResponse(responseCode = "201", description = "Custom field created successfully")
    public Response create(@PathParam("orgId") Long orgId, TaskCustomFieldRequest request) {
        String email = securityIdentity.getPrincipal().getName();
        TaskCustomFieldResponse created = service.create(email, orgId, request);
        return Response.status(Response.Status.CREATED).entity(created).build();
    }

    @PUT
    @Path("/{id}")
    @Operation(summary = "Update task custom field", description = "Updates an existing custom field definition")
    @APIResponse(responseCode = "200", description = "Custom field updated successfully")
    public TaskCustomFieldResponse update(
            @PathParam("orgId") Long orgId,
            @PathParam("id") Long id,
            TaskCustomFieldRequest request) {
        String email = securityIdentity.getPrincipal().getName();
        return service.update(email, orgId, id, request);
    }

    @DELETE
    @Path("/{id}")
    @Operation(summary = "Delete task custom field", description = "Soft-deletes a custom field definition")
    @APIResponse(responseCode = "204", description = "Custom field deleted successfully")
    public Response delete(@PathParam("orgId") Long orgId, @PathParam("id") Long id) {
        String email = securityIdentity.getPrincipal().getName();
        service.delete(email, orgId, id);
        return Response.noContent().build();
    }
}
