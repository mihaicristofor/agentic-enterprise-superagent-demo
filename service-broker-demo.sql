-- SQL Server illustration, not executed or integration-tested.
-- Run only in a dedicated empty disposable database with Broker already enabled.
-- No deployment targets, credentials, or copied commercial schema.
CREATE TABLE dbo.DemoCase (
    CaseId int NOT NULL PRIMARY KEY,
    Priority varchar(10) NOT NULL
);
CREATE TABLE dbo.DemoProcessedEvent (
    EventId uniqueidentifier NOT NULL PRIMARY KEY,
    CaseId int NOT NULL,
    ProcessedAt datetime2 NOT NULL DEFAULT sysutcdatetime()
);
CREATE MESSAGE TYPE [//demo/CaseEscalated] VALIDATION = NONE;
CREATE CONTRACT [//demo/CaseContract] ([//demo/CaseEscalated] SENT BY INITIATOR);
CREATE QUEUE dbo.DemoSenderQueue;
CREATE QUEUE dbo.DemoReceiverQueue;
CREATE SERVICE [//demo/Sender] ON QUEUE dbo.DemoSenderQueue;
CREATE SERVICE [//demo/Receiver] ON QUEUE dbo.DemoReceiverQueue ([//demo/CaseContract]);
GO
CREATE PROCEDURE dbo.DemoReceiveOne
AS
BEGIN
    SET NOCOUNT ON;
    SET XACT_ABORT ON;
    DECLARE @handle uniqueidentifier, @type nvarchar(256), @payload varbinary(max),
            @event uniqueidentifier, @case int, @json nvarchar(max);
    BEGIN TRY
        BEGIN TRAN;
        WAITFOR (
            RECEIVE TOP (1) @handle=conversation_handle,
                @type=message_type_name, @payload=message_body
            FROM dbo.DemoReceiverQueue
        ), TIMEOUT 1000;
        IF @handle IS NULL
        BEGIN
            COMMIT;
            RETURN;
        END;
        IF @type = N'//demo/CaseEscalated'
        BEGIN
            SET @json=CONVERT(nvarchar(max),@payload);
            IF ISJSON(@json)<>1 THROW 51000,'Invalid event payload',1;
            SET @event=TRY_CONVERT(uniqueidentifier,JSON_VALUE(@json,'$.eventId'));
            SET @case=TRY_CONVERT(int,JSON_VALUE(@json,'$.caseId'));
            IF @event IS NULL OR @case IS NULL THROW 51001,'Missing event coordinates',1;
            -- Deduplication and business effect share one transaction.
            IF EXISTS (SELECT 1 FROM dbo.DemoProcessedEvent WITH (UPDLOCK,HOLDLOCK)
                       WHERE EventId=@event AND CaseId<>@case)
                THROW 51002,'Event identifier collision',1;
            IF NOT EXISTS (SELECT 1 FROM dbo.DemoProcessedEvent WITH (UPDLOCK,HOLDLOCK)
                           WHERE EventId=@event)
            BEGIN
                UPDATE dbo.DemoCase SET Priority='high' WHERE CaseId=@case;
                IF @@ROWCOUNT<>1 THROW 51003,'Unknown case',1;
                INSERT dbo.DemoProcessedEvent(EventId,CaseId) VALUES(@event,@case);
            END;
            END CONVERSATION @handle;
        END
        ELSE IF @type IN (N'http://schemas.microsoft.com/SQL/ServiceBroker/EndDialog',
                          N'http://schemas.microsoft.com/SQL/ServiceBroker/Error')
            END CONVERSATION @handle;
        ELSE
            THROW 51004,'Unexpected message type',1;
        COMMIT;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT>0 ROLLBACK;
        THROW;
    END CATCH;
END;
GO
-- Manual sender invocation in the isolated database (example).
-- The other dialog endpoint must also be drained/closed by a sender-side handler.
-- Deliberately omit automatic activation; production poison-message handling,
-- retry limits, permissions, diagnostics, encryption, and integration tests
-- must be designed for the specific deployment.
