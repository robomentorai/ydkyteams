from database import application_database

# Find the most recently created user
res = application_database.client.table('users').select('id, name, created_at').order('created_at', desc=True).limit(1).execute()
if res.data:
    newest_user = res.data[0]
    print(f"Newest user: {newest_user}")
    
    # Find invites with null invited_user_id
    invites = application_database.client.table('invites').select('id, status, invited_user_id').eq('status', 'accepted').is_('invited_user_id', 'null').execute()
    for inv in invites.data:
        print(f"Linking invite {inv['id']} to user {newest_user['id']}")
        application_database.client.table('invites').update({'invited_user_id': newest_user['id']}).eq('id', inv['id']).execute()
    print("Done")
