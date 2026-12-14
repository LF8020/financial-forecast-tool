package ca.fanshawec.capstone.server.asset;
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
public interface AssetRepository extends CrudRepository<Asset, Long> {
    
    //LF: Simple delete query, takes assetId and deletes it from the Asset table
    @Modifying
    @Transactional
    @Query("DELETE from Asset WHERE ID = ?1 AND ?2 = false OR ID = ?1 AND scenario.locked = false")
    int delete(Long ID, Boolean isAdvisor);

    //LF: Query to find all assets which have the scenarioId of the input
    @Query("SELECT a from Asset a WHERE a.scenario.id = ?1 AND ?2 = FALSE OR a.scenario.id = ?1 AND a.scenario.locked = false")
    java.util.Optional<List<AssetReturn>> findAssetsById(Long scenarioId, Boolean isAdvisor);

    @Query("SELECT a from Asset a WHERE a.id = ?1 AND a.scenario.client.id = ?2 AND ?3 = FALSE OR a.id = ?1 AND a.scenario.client.id = ?2 AND a.scenario.locked = false")
    java.util.Optional<Asset> findById(Long id, Long clientId, Boolean isAdvisor);
}