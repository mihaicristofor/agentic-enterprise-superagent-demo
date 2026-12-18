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

-- Asynchronous trigger example: an explicit request table is the producer.
-- SEND participates in the caller's transaction; business processing is deferred.
-- Separate source table avoids recursive activation of the receiver's target update.
CREATE TABLE dbo.DemoEscalationRequest (
    RequestId uniqueidentifier NOT NULL PRIMARY KEY DEFAULT NEWID(),
    CaseId int NOT NULL REFERENCES dbo.DemoCase(CaseId)
);
GO
CREATE TRIGGER dbo.DemoQueueEscalation
ON dbo.DemoEscalationRequest AFTER INSERT
AS
BEGIN
    SET NOCOUNT ON;
    DECLARE @event uniqueidentifier, @case int, @dialog uniqueidentifier, @body nvarchar(max);
    -- Handle all inserted rows, not just a scalar assignment from inserted.
    DECLARE requests CURSOR LOCAL FAST_FORWARD FOR SELECT RequestId,CaseId FROM inserted;
    OPEN requests;
    FETCH NEXT FROM requests INTO @event,@case;
    WHILE @@FETCH_STATUS=0
    BEGIN
        SET @body=(SELECT @event AS eventId,@case AS caseId FOR JSON PATH,WITHOUT_ARRAY_WRAPPER);
        BEGIN DIALOG CONVERSATION @dialog
          FROM SERVICE [//demo/Sender] TO SERVICE N'//demo/Receiver'
          ON CONTRACT [//demo/CaseContract] WITH ENCRYPTION=OFF;
        SEND ON CONVERSATION @dialog MESSAGE TYPE [//demo/CaseEscalated] (@body);
        FETCH NEXT FROM requests INTO @event,@case;
    END;
    CLOSE requests;
    DEALLOCATE requests;
END;
GO
-- In a disposable database:
-- INSERT dbo.DemoCase VALUES (1,'normal'), (2,'normal');
-- INSERT dbo.DemoEscalationRequest(CaseId) VALUES (1),(2);
-- EXEC dbo.DemoReceiveOne; EXEC dbo.DemoReceiveOne;
-- Sender-side EndDialog cleanup and activation/poison handling remain deployment work.
