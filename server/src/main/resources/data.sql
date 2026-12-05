-- Data here will be inserted into the database when the server starts.
INSERT INTO Client (Name, Email, Phone, Password)
    VALUES ('Jane Smith', 'jane.smith@example.com', '+1 (555) 555-5556', 'password456');
INSERT INTO Client (Name, Advisor_ID, Email, Phone, Password)
    VALUES ('John Doe', 1, 'john.doe@example.com', '+1 (555) 555-5555', 'password123');

INSERT INTO Scenario (Client_ID, Name, Description, Locked)
    VALUES (1, 'Investment Plan', 'Jane Smith needs to Jane Invest.', false);
INSERT INTO Scenario (Client_ID, Name, Description, Locked)
    VALUES (2, 'Retirement Plan', 'John Doe needs to John Retire.', false);

INSERT INTO Asset (Scenario_ID, Name, Description)
    VALUES (1, 'Savings Account', 'High Yield Savings Account');
INSERT INTO Asset (Scenario_ID, Name, Description)
    VALUES (1, 'Stocks', 'Tech Stocks');
INSERT INTO Asset (Scenario_ID, Name, Description)
    VALUES (2, 'House', 'House on Smith Street');
INSERT INTO Asset (Scenario_ID, Name, Description)
    VALUES (2, 'Car', 'Toyota');

INSERT INTO Operation (Asset_ID, Type, Worth)/* Savings account with $100,000 */
    VALUES (1, 0, 100000);
INSERT INTO Operation (Asset_ID, Type, Worth)/* Investment account with $20,000 */
    VALUES (2, 0, 20000);
INSERT INTO Operation (Asset_ID, Type, Schedule, Worth, Target_ID)/* Payout from investment account yearly */
    VALUES (2, 2, 6, 10, 2);
INSERT INTO Operation (Asset_ID, Type, Schedule, Worth, Target_ID, Source_ID)/* Monthly contribution to investment account from savings account */
    VALUES (2, 1, 2, 200, 2, 1);
