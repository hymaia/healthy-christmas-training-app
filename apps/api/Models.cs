namespace PoleNordSante.Api;

public enum Priority { LOW, NORMAL, URGENT }
public enum MessageStatus { unread, read, answered }

public class Doctor
{
    public int Id { get; set; }
    public string Name { get; set; } = "";
    // Real availability timestamp. Wait-time labels ("under 10 min"…) are computed, never stored.
    public DateTime NextAvailableAt { get; set; }
}

public class Consultation
{
    public int Id { get; set; }
    public string Title { get; set; } = "";
    public string ElfId { get; set; } = "";
    public Priority Priority { get; set; }
    // Legacy column kept for old reports: integer severity codes 0/1/2.
    public int Severity { get; set; }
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
