package ca.fanshawec.capstone.server.operation;

import org.springframework.transaction.annotation.Transactional;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.CrudRepository;
import org.springframework.data.rest.core.annotation.RepositoryRestResource;
import org.springframework.web.bind.annotation.CrossOrigin;
import java.util.List;

//LF: Assets as a whole will likely be modified or split in the future to acoomodate multiple asset types.
@CrossOrigin
@RepositoryRestResource(collectionResourceRel = "assets", path = "assets")
public interface OperationRepository extends CrudRepository<Operation, Long> {

    // LF: Simple delete query, takes operationId and deletes it from the Operation table. Authentication handled in controller.
    @Modifying
    @Transactional
    @Query("DELETE from Operation WHERE ID = ?1")
    int delete(Long ID);

    // LF: Query to find all operations which have the assetId of the input
    // RD: Simulation needs operation IDs the old query referenced nonexistent assetId instead of o.asset.id.
    @Query("SELECT o.id, o.asset.id, o.type, o.schedule, o.worth, t.id, s.id FROM Operation o LEFT JOIN o.targetOperation t LEFT JOIN o.sourceOperation s WHERE o.asset.id = ?1 AND o.asset.scenario.client.id = ?2 AND (?3 = false OR o.asset.scenario.locked = false)")
    java.util.Optional<List<OperationReturn>> findOperationsByAssetId(Long assetId, Long clientId, Boolean isAdvisor);

    // LF: Query to find all operations which have the operationId of the input
    @Query("SELECT o from Operation o WHERE o.id = ?1 AND o.asset.scenario.client.id = ?2 AND ?3 = FALSE OR o.id = ?1 AND o.asset.scenario.client.id = ?2 AND o.asset.scenario.locked = false")
    java.util.Optional<Operation> findById(Long operationId, Long clientId, Boolean isAdvisor);

}