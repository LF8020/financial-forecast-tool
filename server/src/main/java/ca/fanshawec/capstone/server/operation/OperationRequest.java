package ca.fanshawec.capstone.server.operation;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Value;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;

//LF: OperationRequest class, this class helps automate some error handling and authentication on inputs.
@JsonIgnoreProperties(ignoreUnknown = true)
@Value 
@AllArgsConstructor
public class OperationRequest {
    @JsonProperty("id")
    @NotNull(message = "Id must not be null", groups = {IdCheck.class})
    private Long id;
    @JsonProperty("clientId")
    @NotNull(message = "ClientId must not be null", groups = {AuthCheck.class})
    private Long clientId;
    @JsonProperty("clientPassword")
    @Size(min = 5, max = 99, message = "Password must be longer than 4 characters and shorter than 100", groups = {AuthCheck.class})
    @NotBlank(message = "Password must not be blank", groups = {AuthCheck.class})
    private String clientPassword;
    @JsonProperty("assetId")
    @NotNull(message = "AssetId must not be null", groups = {UpdateCheck.class, InfoCheck.class})
    private Long assetId;
    @JsonProperty("type")
    @NotNull(message = "Type must not be null", groups = {UpdateCheck.class})
    private Integer type;
    @JsonProperty("schedule")
    @NotNull(message = "Schedule must not be null", groups = {UpdateCheck.class})
    private Integer schedule;
    @JsonProperty("worth")
    @NotNull(message = "Worth must not be null", groups = {UpdateCheck.class})
    private Long worth;
    @JsonProperty("targetId")
    private Long targetId;
    @JsonProperty("sourceId")
    private Long sourceId;

    public interface AuthCheck {}
    public interface UpdateCheck {}
    public interface IdCheck {}
    public interface InfoCheck {}
}
