"""Local database operator only. Never expose role assignment through signup."""
import os
import psycopg


def assign(db, account, role):
    if role not in ("citizen", "volunteer", "admin"):
        raise ValueError("Unknown role")
    with db.transaction():
        row = db.execute("update accounts set role=%s where id=%s returning id",
                         (role, account)).fetchone()
        if not row:
            raise ValueError("Unknown account")
        db.execute("delete from sessions where owner=%s", (account,))
        db.execute("""insert into audit_log(actor,actor_role,action)
                      values (%s,%s,'role_set_by_local_operator')""", (account, role))


if __name__ == "__main__":
    with psycopg.connect(host="127.0.0.1", port=55432, dbname="nyaya", user="nyaya_app",
                         password=os.environ["NYAYA_DB_PASSWORD"]) as db:
        assign(db, int(input("Account ID: ")), input("Role (citizen, volunteer, admin): ").strip())
    print("Role applied. Log in again.")
