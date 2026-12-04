package ca.fanshawec.capstone.server.operation;

//LF: Operation return record, as without it and only returning 'operation' would also return everything associated with 
//    operations up the chain, assets, scenarios, clients even client passwords. This only sends back what we need.
public record OperationReturn(Long id, Long assetId, Long targetId, Integer type, Integer schedule, Long value){
    
}
