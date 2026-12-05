package ca.fanshawec.capstone.server.operation;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

import java.util.Collections;
import java.util.List;

import ca.fanshawec.capstone.server.client.Client;
import ca.fanshawec.capstone.server.client.ClientRepository;
import ca.fanshawec.capstone.server.exception.ItemNotFoundException;
import ca.fanshawec.capstone.server.exception.UnauthorizedException;
import ca.fanshawec.capstone.server.asset.AssetRepository;
import ca.fanshawec.capstone.server.asset.Asset;
import lombok.RequiredArgsConstructor;

@CrossOrigin
@RestController
@RequestMapping("/api/operations")
@RequiredArgsConstructor 

//LF: All input should be sanitized and validated to prevent actions by malicious actors, especially SQL injection attacks.
//    Additionally, encryption should be used for not only client passwords but also other sensitive data such as the financial information contained in scenarios and assets.
//    All sensitive information will be encrypted at rest and in transit using X25519MLKEM768, a post-quantum encryption algorithm.

//LF: Controller for Asset. All HTTP paths for asset will be handled here.
//    Assets as a whole will likely be modified or split in the future to acoomodate multiple asset types.
public class OperationController {
    private final OperationRepository operationRepository;
    private final AssetRepository assetRepository;
    private final ClientRepository clientRepository;

    
    //LF: Update an individual asset. Explicitly requires:
    /*
        AssetRequest{
            Long: Id  (assetId)
            Long: clientId
            Long: assetId
            Long: targetId (Can be null if not applicable to operation type)
            Long: sourceId (Can be null if not applicable to operation type or not needed)
            String: clientPassword
            Integer: type
            Integer: schedule
            Long: worth
        }
    */
    @PutMapping
    public ResponseEntity<OperationReturn> updateOne(@Validated({OperationRequest.IdCheck.class, OperationRequest.AuthCheck.class, OperationRequest.UpdateCheck.class}) @RequestBody OperationRequest operationReq) {//LF: Likely needs some sort of validation to prevent malicious deletions by bad actors and a way to delete assets associated with the scenario.
        //LF: TODO: Decrypt request
        Client clientCheck = clientRepository.findByAuth(operationReq.getClientId(), operationReq.getClientPassword())
            .orElseThrow(() -> new ItemNotFoundException("Client not found or password authentication failed. ID: " + operationReq.getClientId()));
        Asset assetCheck = assetRepository.findById(operationReq.getAssetId(), operationReq.getClientId(), operationReq.getClientPassword() != clientCheck.getPassword()).orElseThrow(() -> new ItemNotFoundException("Asset doesn't exist in database or client doesn't have access. AssetId: " + operationReq.getAssetId()));
        Operation targetOperation = operationRepository.findById(operationReq.getId(), operationReq.getClientId(), operationReq.getClientPassword() != clientCheck.getPassword()).orElseThrow(() -> new ItemNotFoundException("Operation doesn't exist in database or client doesn't have access. OperationId: " + operationReq.getId()));
        Operation sourceOperation = operationRepository.findById(operationReq.getSourceId(), operationReq.getClientId(), operationReq.getClientPassword() != clientCheck.getPassword()).orElse(null);//LF: SourceId is optional, this just checks if it exists and is accessible to the client then runs a check on type at the next line, if not it will be null.
        if(targetOperation != null){ 
            if(operationReq.getType() == 0 ){//LF: If the operation type is 1, then the targetId must be null, as it is not applicable to this type of operation.
                throw new UnauthorizedException("TargetId is not applicable to this type of operation. OperationId: " + operationReq.getId());
            }
            else if (targetOperation.getType() != 0){//LF: If the targetId is not null, then the target operation must be of type 0, as it is the only type that can be targeted by other operations.
                throw new UnauthorizedException("TargetId target a value type operation. TargetId: " + targetOperation.getId());
            }
        }
        else{ 
            if(operationReq.getType() == 2){//LF: If the operation type is 2, then the targetId must not be null, as it's needed for this type of operation.
                throw new UnauthorizedException("TargetId is required for this type of operation. OperationId: " + operationReq.getId());
            }
        }
        if (sourceOperation != null){
            if (operationReq.getType() == 0){//LF: If the operation type is 0, then the sourceId must be null.
                throw new UnauthorizedException("SourceId is not applicable to this type of operation. OperationId: " + operationReq.getId());
            }
            else if (sourceOperation.getType() != 0){//LF: If the sourceId is not null, then the source operation must be of type 0, as it is the only type that can be used as a source for other operations.
                throw new UnauthorizedException("SourceId target a value type operation. SourceId: " + sourceOperation.getId());
            }
        }
        Operation operationToReturn = operationRepository.save(new Operation(operationReq.getId(), assetCheck, operationReq.getType(), operationReq.getSchedule(), operationReq.getWorth(), targetOperation, sourceOperation));
        OperationReturn returnOperation = new OperationReturn(operationToReturn.getId(), operationToReturn.getAsset().getId(), operationToReturn.getType(), operationToReturn.getSchedule(), operationToReturn.getWorth(), operationToReturn.getTargetOperation() != null ? operationToReturn.getTargetOperation().getId() : null, operationToReturn.getSourceOperation() != null ? operationToReturn.getSourceOperation().getId() : null);
        //LF: TODO: Encrypt Response
        return new ResponseEntity<OperationReturn>(returnOperation, HttpStatus.OK);
    }

    //LF: Delete an individual asset. Explicitly requires:
    /*
        AssetRequest{
            Long: Id  (assetId)
            Long: clientId
            String: clientPassword
        }
    */
    @DeleteMapping
    public ResponseEntity<Integer> deleteOne(@Validated({OperationRequest.IdCheck.class, OperationRequest.AuthCheck.class}) @RequestBody OperationRequest operationReq) {//LF: Likely needs some sort of validation to prevent malicious deletions by bad actors and a way to delete assets associated with the scenario.
        //LF: TODO: Decrypt request
        Client clientCheck = clientRepository.findByAuth(operationReq.getClientId(), operationReq.getClientPassword())
            .orElseThrow(() -> new ItemNotFoundException("Client not found or password authentication failed. ID: " + operationReq.getClientId()));
        operationRepository.findById(operationReq.getId(), clientCheck.getId(), clientCheck.getPassword() != operationReq.getClientPassword())
            .orElseThrow(() -> new ItemNotFoundException("Operation doesn't exist or client doesn't have access. OperationId: " + operationReq.getId()));
        int deleted = operationRepository.delete(operationReq.getId());
        //LF: TODO: Encrypt response
        return new ResponseEntity<Integer>(deleted, HttpStatus.OK);
    }

    //LF: Create an operation. Explicitly requires:
    /*
        OperationRequest{
            Long: clientId
            String: clientPassword
            Long: assetId
            Long: targetId (Can be null if not applicable to operation type)
            Long: sourceId (Can be null if not applicable to operation type or not needed)
            Integer: type
            Integer: schedule
            Long: worth
        }
    */
    @PostMapping
    public ResponseEntity<OperationReturn> createOne(@Validated({OperationRequest.AuthCheck.class, OperationRequest.UpdateCheck.class}) @RequestBody OperationRequest operationReq) {//LF: Input validation and sanitization is needed here to prevent bad actors from creating invalid scenarios. Password should be encrypted using X25519MLKEM768.
        //LF: TODO: Decrypt request
        Client clientCheck = clientRepository.findByAuth(operationReq.getClientId(), operationReq.getClientPassword())
            .orElseThrow(() -> new ItemNotFoundException("Client not found or password authentication failed. ID: " + operationReq.getClientId()));
        Asset assetCheck = assetRepository.findById(operationReq.getAssetId(), clientCheck.getId(), clientCheck.getPassword() != operationReq.getClientPassword())
            .orElseThrow(() -> new ItemNotFoundException("Asset doesn't exist or client doesn't have access. AssetId: " + operationReq.getAssetId()));
        
        Operation targetOperation = operationRepository.findById(operationReq.getTargetId(), operationReq.getClientId(), operationReq.getClientPassword() != clientCheck.getPassword()).orElse(null);//LF: TargetId is optional, this just checks if it exists and is accessible to the client then runs a check on type at the next line, if not it will be null.
        Operation sourceOperation = operationRepository.findById(operationReq.getSourceId(), operationReq.getClientId(), operationReq.getClientPassword() != clientCheck.getPassword()).orElse(null);//LF: SourceId is optional, this just checks if it exists and is accessible to the client then runs a check on type at the next line, if not it will be null.
        if(targetOperation != null){ 
            if(operationReq.getType() == 0 ){//LF: If the operation type is 1, then the targetId must be null, as it is not applicable to this type of operation.
                throw new UnauthorizedException("TargetId is not applicable to this type of operation. OperationId: " + operationReq.getId());
            }
            else if (targetOperation.getType() != 0){//LF: If the targetId is not null, then the target operation must be of type 0, as it is the only type that can be targeted by other operations.
                throw new UnauthorizedException("TargetId target a value type operation. TargetId: " + targetOperation.getId());
            }
        }
        else{ 
            if(operationReq.getType() == 2){//LF: If the operation type is 2, then the targetId must not be null, as it's needed for this type of operation.
                throw new UnauthorizedException("TargetId is required for this type of operation. OperationId: " + operationReq.getId());
            }
        }
        if (sourceOperation != null){
            if (operationReq.getType() == 0){//LF: If the operation type is 0, then the sourceId must be null.
                throw new UnauthorizedException("SourceId is not applicable to this type of operation. OperationId: " + operationReq.getId());
            }
            else if (sourceOperation.getType() != 0){//LF: If the sourceId is not null, then throw an error saying the source operation must be of type 0, as it is the only type that can be used as a source for other operations.
                throw new UnauthorizedException("SourceId can only target a value type operation. SourceId: " + sourceOperation.getId());
            }
        }
        Operation newOperation = operationRepository.save(new Operation(assetCheck, operationReq.getType(), operationReq.getSchedule(), operationReq.getWorth(), targetOperation, sourceOperation));
        //LF: TODO: Encrypt response
        OperationReturn returnOperation = new OperationReturn(
            newOperation.getId(), 
            newOperation.getAsset().getId(), 
            newOperation.getType(), 
            newOperation.getSchedule(), 
            newOperation.getWorth(),
            newOperation.getTargetOperation() != null ? newOperation.getTargetOperation().getId() : null,
            newOperation.getSourceOperation() != null ? newOperation.getSourceOperation().getId() : null
        );
        return new ResponseEntity<OperationReturn>(returnOperation, HttpStatus.OK);
    }

    //LF: Get all operations related to an asset. Explicitly requires:
    /*
        OperationRequest{
            Long: clientId
            String: clientPassword
            Long: assetId
        }
    */
    @PostMapping("/get")
    public ResponseEntity<List<OperationReturn>> getOperations(@Validated({OperationRequest.AuthCheck.class, OperationRequest.InfoCheck.class}) @RequestBody OperationRequest operationReq) {//LF: Input validation and sanitization is needed here to prevent bad actors from creating invalid clients. Password should be encrypted in storage and in transit using X25519MLKEM768.
        //LF: TODO: Decrypt request
        Client clientCheck = clientRepository.findByAuth(operationReq.getClientId(), operationReq.getClientPassword())
            .orElseThrow(() -> new ItemNotFoundException("Client not found or password authentication failed. ID: " + operationReq.getClientId()));
        List<OperationReturn> operationList = operationRepository.findOperationsByAssetId(operationReq.getAssetId(), clientCheck.getId(), operationReq.getClientPassword() != clientCheck.getPassword()).orElse(Collections.emptyList());
        //LF: TODO: Encrypt reponse
        return new ResponseEntity<List<OperationReturn>>(operationList, HttpStatus.OK);        
    }
}