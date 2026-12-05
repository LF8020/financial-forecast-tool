package ca.fanshawec.capstone.server.operation;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.RequiredArgsConstructor;
import lombok.ToString;

import org.hibernate.annotations.OnDelete;
import org.hibernate.annotations.OnDeleteAction;

import ca.fanshawec.capstone.server.asset.Asset;
import jakarta.annotation.Nonnull;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToMany;

@Entity
@Data
// @NoArgsConstructor 
@RequiredArgsConstructor
@AllArgsConstructor 
//LF: Class for Operation, which holds all the data pertaining to operations conducted under each invidiaul asset which are contained within a scenario.
//    Has a many-to-one relationship from here to Asset.
public class Operation {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private long id;
    @ToString.Exclude
    @ManyToOne
    @OnDelete(action = OnDeleteAction.CASCADE)
    @JoinColumn(name = "asset_id", nullable = false)
    @Nonnull 
    private Asset asset;//Reference to asset this operation is under.

    @Nonnull // What type the operation is. 0 being value, 1 being addition/subtraction, 2 being percentage addition/subtraction each schedule. Types 1 and 2 require a schedule and a value.
    private Integer type; //Type 0 requires a value and is the base value for the asset. Type 1 and 2 can be used to modify the value of type 0 operations. An asset can have multiple type 0 operations for different purposes (worth and mortgage for instance).

    @Nonnull 
    private Integer schedule;//Schedule represents on what schedule the operation occurs. 0 being one-time, 1 being daily, 2 being weekly, 3 being bi-weekly, 4 being monthly, 5 being quarterly, 6 being yearly.

    @Nonnull
    private Long value;//Value represents the value of the operation. If type is 0 then it's one of the asset's values, could be mortgage or worth. If type is 1 then it's addition or substraction of this value based on schedule for the value operation it's pointing to. If type is 2 then it's a percentage of the value it's pointing to being subtracted or added based on schedule.
    @OneToMany
    @OnDelete (action = OnDeleteAction.CASCADE)
    @JoinColumn(name = "operation_id", nullable = true)
    private Operation targetOperation;// TargetOperation targets operations which are modified by this operation. That way if there's multiple valueOperations then you can specify which is modified. 
    // Value operations can not have a target operation.
    // Addition/subtraction operations do not need a target operation and in client will apply to overall net worth.
    // Percentage operations must specify a target operation.
    @OneToMany
    @OnDelete (action = OnDeleteAction.CASCADE)
    @JoinColumn(name = "operation_id", nullable = true)
    private Operation sourceOperation;// sourceOperation is an operation to take value from to facilitate this operation in the case of type 1 and 2 operations, type 0 can not have a source operation. This can be used for mortgage payments or bills for instance. This is optional and if not specified will simply be added or subtracted without a source for things such as income or expenses.

    @Builder
    public Operation(Asset asset, Integer type, Integer schedule, Long value, Operation targetOperation, Operation sourceOperation) {
        this.asset = asset;
        this.type = type;
        this.schedule = schedule;
        this.value = value;
        this.targetOperation = targetOperation;
        this.sourceOperation = sourceOperation;
    }
}