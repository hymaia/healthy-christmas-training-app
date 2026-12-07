namespace PoleNordSante.Api;

public enum SeverityLevel { LOW, MEDIUM, HIGH }
public enum MessageStatus { unread, read, answered }

public class Doctor
{
    public int Id { get; set; }
    public string Name { get; set; } = "";
    // Real availability timestamp. Wait-time labels ("under 10 min"…) are computed, never stored.
    public DateTime NextAvailableAt { get; set; }

    public bool IsAvailableWithinMinutes(int minutes) =>
        (NextAvailableAt - DateTime.UtcNow).TotalSeconds <= minutes;
}

public class Consultation
{
    public int Id { get; set; }
    public string Title { get; set; } = "";
    public string ElfId { get; set; } = "";
    public int Age { get; set; }               // elf age in years — numeric, not a label
    public SeverityLevel Severity { get; set; } // enum, not an integer code
    // Priority (LOW | NORMAL | URGENT) is intentionally NOT in the system yet:
    // it is the feature the exercises add (new column + filter).
    public DateTime CreatedAt { get; set; }
    public List<Message> Messages { get; set; } = new();
}

public class Message
{
    public int Id { get; set; }
    public int ConsultationId { get; set; }
    public string Sender { get; set; } = "";
    public string Body { get; set; } = "";
    public string? PhotoUrl { get; set; }
    public MessageStatus Status { get; set; }
    public DateTime SentAt { get; set; }
}

public record User(string Handle, string Role);
