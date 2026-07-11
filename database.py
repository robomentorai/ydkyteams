"""
Database Management Module for Mind Quest Application
Handles user authentication, session management, and friend invitations
Migrated to Supabase API Client (stateless/serverless ready)
"""

import os
from datetime import datetime, timedelta, timezone
import hashlib
import uuid
import json
import logging
from supabase import create_client, Client

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

class Database:
    """Main database class for handling all data operations using Supabase API"""
    
    def __init__(self):
        """Initialize Supabase client"""
        self.url = os.getenv("SUPABASE_URL")
        self.key = os.getenv("SUPABASE_KEY")
        
        self.client: Client = None
        
        if not self.url or not self.key:
            logger.warning("SUPABASE_URL or SUPABASE_KEY not found in environment variables. Database operations will fail.")
        else:
            try:
                self.client = create_client(self.url, self.key)
                logger.info("Supabase client initialized successfully")
            except Exception as e:
                logger.error(f"Failed to initialize Supabase client: {e}")

    # Helper to check client
    def _check_client(self):
        if not self.client:
            logger.error("Supabase client is not initialized")
            return False
        return True

    def initialize_database_schema(self):
        """
        No-op for Supabase API client. 
        Tables should be created in the Supabase Dashboard SQL Editor.
        """
        pass
    
    def generate_password_hash(self, plain_password):
        """Generate secure password hash using SHA-256 algorithm"""
        return hashlib.sha256(plain_password.encode('utf-8')).hexdigest()
    
    def create_user(self, name, email, occupation, age_range, zodiac_sign, password, clerk_id=None, image_url=None):
        """Create a new user account"""
        if not self._check_client(): return {'success': False, 'error': 'Database connection failed'}

        try:
            # Check if email exists
            res = self.client.table('users').select('*').eq('email', email.lower()).execute()
            if res.data:
                # If clerk_id or image_url is provided, check if we can merge
                existing_user = res.data[0]
                if (clerk_id and not existing_user.get('clerk_id')) or (image_url and existing_user.get('image_url') != image_url):
                    # Merging opportunity!
                    merge_res = self.sync_clerk_identity(email, clerk_id, image_url)
                    return merge_res
                return {'success': False, 'error': 'Email already registered'}
            
            new_user_id = str(uuid.uuid4())
            secure_password_hash = self.generate_password_hash(password)
            current_timestamp = datetime.now().isoformat()
            
            user_data = {
                'id': new_user_id,
                'name': name,
                'email': email.lower(),
                'occupation': occupation,
                'age_range': age_range,
                'zodiac_sign': zodiac_sign,
                'password_hash': secure_password_hash,
                'clerk_id': clerk_id,
                'image_url': image_url,
                'created_at': current_timestamp,
                'updated_at': current_timestamp,
                'is_active': True
            }

            self.client.table('users').insert(user_data).execute()
            
            return {
                'success': True,
                'user': {
                    'id': new_user_id,
                    'name': name,
                    'email': email.lower(),
                    'occupation': occupation,
                    'age_range': age_range,
                    'zodiac_sign': zodiac_sign,
                    'image_url': image_url,
                    'created_at': current_timestamp
                }
            }
        except Exception as e:
            logger.error(f"Create user error: {e}")
            return {'success': False, 'error': f'Database error: {str(e)}'}

    def sync_clerk_identity(self, email, clerk_id, image_url=None):
        """Link a Clerk ID to an existing email-based user account and sync image"""
        if not self._check_client(): return {'success': False, 'error': 'Database connection failed'}
        try:
            email = email.lower()
            # Find the user
            res = self.client.table('users').select('*').eq('email', email).execute()
            if not res.data:
                return {'success': False, 'error': 'User not found'}
            
            user_record = res.data[0]
            
            needs_update = False
            update_data = {'updated_at': datetime.now().isoformat()}
            
            if clerk_id and user_record.get('clerk_id') != clerk_id:
                needs_update = True
                update_data['clerk_id'] = clerk_id
                
            if image_url and user_record.get('image_url') != image_url:
                needs_update = True
                update_data['image_url'] = image_url
                
            if not needs_update:
                return {
                    'success': True,
                    'user': {
                        'id': user_record['id'],
                        'name': user_record['name'],
                        'email': user_record['email']
                    }
                }
            
            self.client.table('users').update(update_data).eq('id', user_record['id']).execute()
            
            return {
                'success': True,
                'message': 'Identity synced successfully',
                'user': {
                    'id': user_record['id'],
                    'name': user_record['name'],
                    'email': user_record['email']
                }
            }
        except Exception as e:
            logger.error(f"Sync clerk identity error: {e}")
            return {'success': False, 'error': str(e)}

    def get_user_by_email(self, email):
        """Retrieve user account information"""
        if not self._check_client(): return {'success': False, 'error': 'Database connection failed'}

        try:
            res = self.client.table('users').select('*').eq('email', email.lower()).eq('is_active', True).execute()
            
            if res.data:
                user_record = res.data[0]
                return {
                    'success': True,
                    'user': {
                        'id': user_record['id'],
                        'name': user_record['name'],
                        'email': user_record['email'],
                        'occupation': user_record['occupation'],
                        'age_range': user_record['age_range'],
                        'zodiac_sign': user_record['zodiac_sign'],
                        'created_at': user_record['created_at'],
                        'is_active': user_record['is_active']
                    }
                }
            else:
                return {'success': False, 'error': 'User not found'}
        except Exception as e:
            return {'success': False, 'error': f'Database error: {str(e)}'}
    
    def verify_password(self, email, password, clerk_id=None, image_url=None):
        """Verify user login credentials"""
        if not self._check_client(): return {'success': False, 'error': 'Database connection failed'}

        try:
            res = self.client.table('users').select('*').eq('email', email.lower()).eq('is_active', True).execute()
            
            if res.data:
                user_record = res.data[0]
                if user_record['password_hash'] == self.generate_password_hash(password):
                    # If login is successful, check if we need to link the clerk_id or update image
                    needs_sync = False
                    if clerk_id and not user_record.get('clerk_id'):
                        needs_sync = True
                    if image_url and user_record.get('image_url') != image_url:
                        needs_sync = True
                        
                    if needs_sync:
                        self.sync_clerk_identity(email, clerk_id, image_url)
                        
                    return {
                        'success': True,
                        'user': {
                            'id': user_record['id'],
                            'name': user_record['name'],
                            'email': user_record['email'],
                            'occupation': user_record.get('occupation'),
                            'gender': user_record.get('gender'),
                            'age_range': user_record.get('age_range'),
                            'zodiac_sign': user_record.get('zodiac_sign'),
                            'image_url': user_record.get('image_url')
                        }
                    }
            return {'success': False, 'error': 'Invalid credentials'}
        except Exception as e:
            return {'success': False, 'error': f'Database error: {str(e)}'}
    
    def save_user_session(self, user_id, test_session_id, test_results):
        """Save completed session"""
        if not self._check_client(): return {'success': False, 'error': 'Database connection failed'}

        try:
            new_session_id = str(uuid.uuid4())
            current_timestamp = datetime.now().isoformat()
            
            data = {
                'session_id': new_session_id,
                'user_id': user_id,
                'test_session_id': test_session_id,
                'results': str(test_results),
                'created_at': current_timestamp
            }
            
            self.client.table('user_sessions').insert(data).execute()
            return {'success': True, 'session_id': new_session_id}
        except Exception as e:
            return {'success': False, 'error': f'Database error: {str(e)}'}

    def get_latest_user_session(self, user_id):
        """Get latest user session results"""
        if not self._check_client(): return {'success': False, 'error': 'Database connection failed'}
        
        try:
            res = self.client.table('user_sessions').select('*').eq('user_id', user_id).order('created_at', desc=True).limit(1).execute()
            if res.data:
                return {'success': True, 'session': res.data[0]}
            return {'success': False, 'error': 'No session found'}
        except Exception as e:
            return {'success': False, 'error': f'Database error: {str(e)}'}

    # --- Active Session Management ---

    def create_active_session(self, session_id, session_data):
        """Create a new active test session"""
        if not self._check_client(): return False

        try:
            current_timestamp = datetime.now().isoformat()
            
            data = {
                'session_id': session_id,
                'data': session_data, # Supabase client handles JSON serialization automatically
                'created_at': current_timestamp,
                'updated_at': current_timestamp
            }
            
            self.client.table('active_sessions').insert(data).execute()
            return True
        except Exception as e:
            logger.error(f"Failed to create active session: {e}")
            return False

    def get_active_session(self, session_id):
        """Retrieve an active session"""
        if not self._check_client(): return None

        try:
            res = self.client.table('active_sessions').select('data').eq('session_id', session_id).execute()
            if res.data:
                return res.data[0]['data']
            return None
        except Exception as e:
            logger.error(f"Failed to get active session: {e}")
            return None

    def update_active_session(self, session_id, session_data):
        """Update an existing active session"""
        if not self._check_client(): return False

        try:
            data = {
                'data': session_data,
                'updated_at': datetime.now().isoformat()
            }
            self.client.table('active_sessions').update(data).eq('session_id', session_id).execute()
            return True
        except Exception as e:
            logger.error(f"Failed to update active session: {e}")
            return False

    def delete_active_session(self, session_id):
        """Delete an active session"""
        if not self._check_client(): return

        try:
            self.client.table('active_sessions').delete().eq('session_id', session_id).execute()
        except Exception as e:
            logger.error(f"Failed to delete active session: {e}")

    # --- Invites and Other Methods ---

    def get_user_stats(self):
        """Get application usage statistics"""
        if not self._check_client(): return {'success': False, 'error': 'Database connection failed'}

        try:
            # Note: supbase-py doesn't have a direct count() method as clean as SQL, 
            # usually requires select('*', count='exact', head=True)
            
            users_count = self.client.table('users').select('*', count='exact', head=True).eq('is_active', True).execute().count
            sessions_count = self.client.table('user_sessions').select('*', count='exact', head=True).execute().count
            
            return {
                'success': True,
                'stats': {
                    'total_users': users_count,
                    'total_sessions': sessions_count
                }
            }
        except Exception as e:
            return {'success': False, 'error': f'Database error: {str(e)}'}

    def create_invite(self, inviter_user_id, invited_email, inviter_test_results):
        """Create a new friend invitation"""
        if not self._check_client(): return {'success': False, 'error': 'Database connection failed'}

        try:
            new_invite_id = str(uuid.uuid4())
            unique_invite_code = str(uuid.uuid4())[:8]
            invite_created_at = datetime.now(timezone.utc).isoformat()
            
            # Extend expiry for general link invites (365 days) vs targeted ones (7 days)
            is_link_invite = not invited_email or invited_email.lower() == 'link-invite'
            expiry_days = 365 if is_link_invite else 7
            invite_expires_at = (datetime.now(timezone.utc) + timedelta(days=expiry_days)).isoformat()
            
            data = {
                'id': new_invite_id,
                'inviter_user_id': inviter_user_id,
                'invited_email': invited_email.lower() if invited_email else 'link-invite',
                'invite_code': unique_invite_code,
                'inviter_test_results': inviter_test_results,
                'created_at': invite_created_at,
                'expires_at': invite_expires_at,
                'status': 'pending'
            }
            
            self.client.table('invites').insert(data).execute()
            
            return {
                'success': True,
                'invite': {
                    'id': new_invite_id,
                    'invite_code': unique_invite_code,
                    'invited_email': invited_email,
                    'expires_at': invite_expires_at
                }
            }
        except Exception as e:
            return {'success': False, 'error': f'Database error: {str(e)}'}

    def validate_invite_code(self, invite_code):
        """Validate invitation code"""
        if not self._check_client(): return {'success': False, 'error': 'Database connection failed'}

        try:
            # Simple select — avoid FK join that requires PostgREST relationship setup
            res = self.client.table('invites').select('*').eq('invite_code', invite_code).eq('status', 'pending').execute()
            
            if not res.data:
                return {'success': False, 'error': 'Invalid or expired invite code'}
            
            invite_record = res.data[0]
            
            from datetime import timezone as _tz

            def _parse_ts(ts_str):
                """Parse Supabase timestamps robustly across Python versions."""
                # Supabase returns e.g. '2026-04-08 07:56:39.68+00' (space, bare +00)
                # Python <3.11 fromisoformat() can't handle that — normalise first.
                s = ts_str.strip().replace(' ', 'T')
                # '+00' without minutes → '+00:00'
                import re
                s = re.sub(r'([+-]\d{2})$', r'\1:00', s)
                return datetime.fromisoformat(s)

            invitation_expires_at = _parse_ts(invite_record['expires_at'])
            now_utc = datetime.now(_tz.utc)
            if invitation_expires_at.tzinfo is None:
                invitation_expires_at = invitation_expires_at.replace(tzinfo=_tz.utc)
            if now_utc > invitation_expires_at:
                return {'success': False, 'error': 'Invite has expired'}
            
            # Fetch inviter name separately to avoid FK join issues
            inviter_name = "Someone"
            
            # 1. Try extracting name from the inviter's test results (most reliable fallback)
            res_obj = invite_record.get('inviter_test_results', {})
            if isinstance(res_obj, str):
                try: res_obj = json.loads(res_obj)
                except: res_obj = {}
            
            # Map of possible name locations in the analysis JSON
            extracted_name = (
                (res_obj.get('cards_data', {}).get('character_card', {}).get('name') if res_obj.get('cards_data') else None) or
                (res_obj.get('character_card', {}).get('name') if res_obj.get('character_card') else None) or
                (res_obj.get('character_archetype', {}).get('name') if isinstance(res_obj.get('character_archetype'), dict) else res_obj.get('character_archetype'))
            )
            if extracted_name and isinstance(extracted_name, str):
                inviter_name = extracted_name
            
            # 2. Try looking up in users table (if ID matches)
            if invite_record.get('inviter_user_id'):
                try:
                    user_res = self.client.table('users').select('name').eq('id', invite_record['inviter_user_id']).execute()
                    if user_res.data and user_res.data[0].get('name'):
                        inviter_name = user_res.data[0]['name']
                except Exception:
                    pass

            return {
                'success': True,
                'invite': {
                    'id': invite_record['id'],
                    'inviter_user_id': invite_record['inviter_user_id'],
                    'invited_email': invite_record.get('invited_email'),
                    'status': invite_record['status'],
                    'inviter_test_results': invite_record['inviter_test_results'],
                    'expires_at': invite_record['expires_at'],
                    'inviter_name': inviter_name
                }
            }
        except Exception as e:
            return {'success': False, 'error': f'Database error: {str(e)}'}

    def accept_invite(self, invite_code, invited_user_id, invited_test_results):
        """Accept friend invitation
        - Links with invited_email='link-invite' are treated as reusable templates
        - Specific email invites are treated as single-use
        """
        if not self._check_client(): return {'success': False, 'error': 'Database connection failed'}

        try:
            # 1. Fetch the master invite record (allow non-pending for idempotency check)
            res = self.client.table('invites').select('*').eq('invite_code', invite_code).execute()
            if not res.data:
                return {'success': False, 'error': 'Invalid invite code'}
            
            invite_record = res.data[0]
            inviter_uid = invite_record['inviter_user_id']
            is_template = invite_record.get('invited_email') == 'link-invite'

            # ── IDEMPOTENCY: If already accepted by THIS user, return success ──
            if invite_record['status'] == 'accepted':
                if invited_user_id and invite_record.get('invited_user_id') == invited_user_id:
                    return {'success': True, 'message': 'Invite already accepted by you',
                            'connection_id': invite_record['id']}
                elif not is_template:
                    return {'success': False, 'error': 'Invite already accepted by someone else'}

            # ── SILENT LINKING: If results are missing but user_id is present, fetch their existing card ──
            if (not invited_test_results or invited_test_results == 'null' or invited_test_results == '"null"') and invited_user_id:
                try:
                    card_res = self.client.table('character_cards').select('*').eq('user_id', invited_user_id).order('created_at', desc=True).limit(1).execute()
                    if card_res.data:
                        # Repackage the data from 'card_html' (where we store JSON)
                        raw_data = card_res.data[0].get('card_html')
                        if isinstance(raw_data, dict):
                            invited_test_results = json.dumps(raw_data)
                        else:
                            invited_test_results = str(raw_data)
                except Exception as e:
                    print(f"Error fetching existing card for link: {e}")

            # 1.5 Prevent self-connections
            if invited_user_id and inviter_uid == invited_user_id:
                return {'success': False, 'error': 'You cannot connect with yourself.'}

            # 2. Prevent duplicate connections between the same two users
            if invited_user_id:
                # Check for any existing accepted/completed connection in either direction
                # (Perspective doesn't matter for the existence of a link)
                existing = self.client.table('invites').select('id').or_(
                    f"and(inviter_user_id.eq.{inviter_uid},invited_user_id.eq.{invited_user_id}),"
                    f"and(inviter_user_id.eq.{invited_user_id},invited_user_id.eq.{inviter_uid})"
                ).neq('status', 'pending').neq('status', 'expired').execute()
                
                if existing.data:
                    # Return success but pass back the existing ID so the UI handles it smoothly
                    # Fetch inviter name for the response (better UX)
                    inviter_name = "Someone"
                    try:
                        user_res = self.client.table('users').select('name').eq('id', inviter_uid).execute()
                        if user_res.data and user_res.data[0].get('name'):
                            inviter_name = user_res.data[0]['name']
                        else:
                            res_obj = invite_record.get('inviter_test_results', {})
                            if isinstance(res_obj, str):
                                try: res_obj = json.loads(res_obj)
                                except: res_obj = {}
                            inviter_name = (res_obj.get('cards_data', {}).get('character_card', {}).get('name') or 
                                           res_obj.get('character_card', {}).get('name') or "Someone")
                    except:
                        pass
                    return {
                        'success': True, 
                        'message': 'Users are already connected',
                        'connection_id': existing.data[0]['id'],
                        'inviter_name': inviter_name
                    }

            if is_template:
                # 3a. Template logic: Insert a NEW record for this specific friend
                new_data = {
                    'inviter_user_id': inviter_uid,
                    'invited_user_id': invited_user_id,
                    'inviter_test_results': invite_record['inviter_test_results'],
                    'invited_test_results': invited_test_results,
                    'status': 'accepted',
                    'invite_code': f"{invite_code}-joined-{str(uuid.uuid4())[:8]}", # Unique link for this pairing
                    'expires_at': datetime.now(timezone.utc).isoformat(), # Connection records don't expire like invites
                    'invited_email': 'link-invite-accepted' 
                }
                res = self.client.table('invites').insert(new_data).execute()
                connection_id = res.data[0]['id'] if res.data else None
            else:
                # 3b. Traditional logic: Update the existing targeted invite
                data = {
                    'status': 'accepted',
                    'invited_user_id': invited_user_id,
                    'invited_test_results': invited_test_results
                }
                res = self.client.table('invites').update(data).eq('invite_code', invite_code).eq('status', 'pending').execute()
                connection_id = res.data[0]['id'] if res.data else None
            
            # 4. Fetch inviter name for the response (better UX)
            inviter_name = "Someone"
            try:
                user_res = self.client.table('users').select('name').eq('id', inviter_uid).execute()
                if user_res.data and user_res.data[0].get('name'):
                    inviter_name = user_res.data[0]['name']
                else:
                    # Fallback to name in results
                    res_obj = invite_record.get('inviter_test_results', {})
                    if isinstance(res_obj, str):
                        try: res_obj = json.loads(res_obj)
                        except: res_obj = {}
                    inviter_name = (res_obj.get('cards_data', {}).get('character_card', {}).get('name') or 
                                   res_obj.get('character_card', {}).get('name') or "Someone")
            except:
                pass

            return {
                'success': True, 
                'message': 'Invite accepted successfully', 
                'connection_id': connection_id,
                'inviter_name': inviter_name
            }
        except Exception as e:
            return {'success': False, 'error': f'Database error: {str(e)}'}

    def get_user_invites(self, user_id, clerk_id=None):
        """Get all connections for a user — both sent (as inviter) and received (as invited).
        Utilizes a multi-layer search (UUID, Clerk ID, and Email) to bridge fragmented identities.
        """
        if not self._check_client(): return {'success': False, 'error': 'Database connection failed'}
        
        try:
            # 1. Fetch user email to use as a fail-safe fallback
            user_email = None
            u_res = self.client.table('users').select('id, email, clerk_id').or_(
                f'id.eq."{user_id}",clerk_id.eq."{user_id}",clerk_id.eq."{clerk_id}"'
            ).execute()
            
            if u_res.data:
                user_email = u_res.data[0].get('email')
                db_clerk_id = u_res.data[0].get('clerk_id')
                # If we found a real backend UUID, use it
                user_id = u_res.data[0].get('id', user_id)
                
                # If clerk_id was not provided, use the one from the database record
                if not clerk_id and db_clerk_id:
                    clerk_id = db_clerk_id

            # 2. Build the Or filters for sent and received invites
            # Sent: Where user is the inviter (by UUID or Clerk ID)
            sent_filter = f'inviter_user_id.eq."{user_id}"'
            if clerk_id and clerk_id != user_id:
                sent_filter += f',inviter_user_id.eq."{clerk_id}"'
            
            # Received: Where user is the invited party (by UUID, Clerk ID, or Email)
            received_filter = f'invited_user_id.eq."{user_id}"'
            if clerk_id and clerk_id != user_id:
                received_filter += f',invited_user_id.eq."{clerk_id}"'
            if user_email:
                received_filter += f',invited_email.eq."{user_email}"'

            sent_res = self.client.table('invites').select('*').or_(sent_filter).order('created_at', desc=True).execute()
            received_res = self.client.table('invites').select('*').or_(received_filter).order('created_at', desc=True).execute()

            sent_data = []
            for inv in (sent_res.data or []):
                inv['_perspective'] = 'sent'
                sent_data.append(inv)

            received_data = []
            for inv in (received_res.data or []):
                inv['_perspective'] = 'received'
                received_data.append(inv)

            # Deduplicate by id — the same row can appear in both sent and received
            # when the user's clerk_id and db_id both match different filter sides
            seen_ids = set()
            all_invites = []
            for inv in sent_data + received_data:
                if inv['id'] not in seen_ids:
                    seen_ids.add(inv['id'])
                    all_invites.append(inv)

            # Enrich invites with the connected user's name
            for inv in all_invites:
                # We enrich both accepted and pending invites so the user knows who sent/received them
                if True: # Applied name enrichment to all statuses
                    # For sent invites: connected user is the invited_user_id
                    # For received invites: connected user is the inviter_user_id
                    if inv.get('_perspective') == 'received':
                        uid = inv.get('inviter_user_id')
                        # The raw results for the connected person (the inviter) live in inviter_test_results
                        raw_results_for_connected = inv.get('inviter_test_results')
                    else:
                        uid = inv.get('invited_user_id')
                        # The raw results for the connected person (invited) live in invited_test_results
                        raw_results_for_connected = inv.get('invited_test_results')

                    if uid:
                        try:
                            # ── 1. Try users table by primary key or Clerk ID ──
                            u = self.client.table('users').select('id, clerk_id, name, email, image_url').or_(f'id.eq."{uid}",clerk_id.eq."{uid}"').execute()
                            
                            real_uuid = uid
                            real_clerk_id = None
                            
                            if u.data:
                                inv['_connected_name'] = u.data[0].get('name') or u.data[0].get('email', '')
                                inv['_connected_image_url'] = u.data[0].get('image_url')
                                real_uuid = u.data[0].get('id')
                                real_clerk_id = u.data[0].get('clerk_id')

                            # ── 2. Fallback: extract name from embedded character card JSON ──
                            if not inv.get('_connected_name') and raw_results_for_connected:
                                try:
                                    parsed = raw_results_for_connected if isinstance(raw_results_for_connected, dict) else json.loads(raw_results_for_connected)
                                    extracted = (
                                        (parsed.get('cards_data', {}).get('character_card', {}).get('name') if parsed.get('cards_data') else None) or
                                        (parsed.get('character_card', {}).get('name') if isinstance(parsed.get('character_card'), dict) else None) or
                                        (parsed.get('character_archetype', {}).get('name') if isinstance(parsed.get('character_archetype'), dict) else None)
                                    )
                                    if extracted and isinstance(extracted, str):
                                        inv['_connected_name'] = extracted
                                except Exception:
                                    pass

                            # ── 3. Last resort: try email field as a fallback identifier ──
                            if not inv.get('_connected_name') and uid and not u.data:
                                if inv.get('invited_email') and inv.get('invited_email') not in ('link-invite', 'link-invite-accepted'):
                                    inv['_connected_name'] = inv['invited_email']

                            # ── Fetch fresh character_card data for the connected user ──
                            card_filter = f'user_id.eq."{real_uuid}"'
                            if real_clerk_id and real_clerk_id != real_uuid:
                                card_filter += f',user_id.eq."{real_clerk_id}"'
                            if uid not in (real_uuid, real_clerk_id):
                                card_filter += f',user_id.eq."{uid}"'
                                
                            latest_card = self.client.table('character_cards').select('card_id, card_html').or_(card_filter).order('created_at', desc=True).limit(1).execute()
                            
                            fresh_results = None
                            if latest_card.data:
                                try:
                                    fresh_results = json.loads(latest_card.data[0]['card_html'])
                                    # Ensure standard packaging matches our fallback format
                                    if 'cards_data' not in fresh_results and 'character_card' in fresh_results:
                                        fresh_results = {'cards_data': fresh_results}
                                    fresh_results['card_id'] = latest_card.data[0]['card_id']
                                    fresh_results['analysis_id'] = latest_card.data[0]['card_id']
                                except Exception as e:
                                    logger.error(f"Failed to parse card for user {uid}: {e}")
                                    
                            if not fresh_results:
                                # Fallback to raw analysis if no card generated yet
                                latest_analysis = self.client.table('personality_analysis').select('*').or_(card_filter).order('created_at', desc=True).limit(1).execute()
                                if latest_analysis.data:
                                    fresh_results = latest_analysis.data[0].get('analysis_data', {})
                                    if isinstance(fresh_results, str):
                                        try:
                                            fresh_results = json.loads(fresh_results)
                                        except:
                                            fresh_results = {}
                                    
                                    # Pack it just like we do in get_public_card so SyncTab doesn't resort to hardcoded defaults
                                    if 'cards_data' not in fresh_results:
                                        fresh_results = {
                                            'cards_data': {
                                                'character_card': fresh_results.get('character_archetype', {}),
                                                'personality_card': fresh_results,
                                                'growth_card': {'tips': fresh_results.get('growth_areas', [])}
                                            }
                                        }
                                        
                                    if 'analysis_id' not in fresh_results and latest_analysis.data[0].get('analysis_id'):
                                        fresh_results['analysis_id'] = latest_analysis.data[0].get('analysis_id')

                            if fresh_results:
                                if inv.get('_perspective') == 'received':
                                    inv['inviter_test_results'] = fresh_results
                                else:
                                    inv['invited_test_results'] = fresh_results

                        except Exception:
                            pass

            return {'success': True, 'invites': all_invites}
        except Exception as e:
            return {'success': False, 'error': f'Database error: {str(e)}'}

    def delete_invite(self, invite_id, user_id, clerk_id=None):
        """Delete a specific friend connection (invite)"""
        if not self._check_client(): return {'success': False, 'error': 'Database connection failed'}
        try:
            # Resolve all possible IDs for this user to ensure we don't block them 
            # if they created the invite via email or link before getting a UUID
            real_uuid = user_id
            u_res = self.client.table('users').select('id, clerk_id').or_(
                f'id.eq."{user_id}",clerk_id.eq."{user_id}"' + (f',clerk_id.eq."{clerk_id}"' if clerk_id else '')
            ).execute()
            
            if u_res.data:
                real_uuid = u_res.data[0].get('id', user_id)
                clerk_id = u_res.data[0].get('clerk_id', clerk_id)
                
            allowed_ids = {str(user_id), str(real_uuid), str(clerk_id)}
            allowed_ids.discard('None')

            # Verify ownership
            res = self.client.table('invites').select('id, inviter_user_id, invited_user_id').eq('id', invite_id).execute()
            
            if not res.data:
                return {'success': False, 'error': 'Connection not found'}
                
            invite = res.data[0]
            if str(invite.get('inviter_user_id')) not in allowed_ids and str(invite.get('invited_user_id')) not in allowed_ids:
                return {'success': False, 'error': 'Unauthorized to delete this connection'}
                
            self.client.table('invites').delete().eq('id', invite_id).execute()
            
            return {'success': True, 'message': 'Connection removed successfully'}
        except Exception as e:
            return {'success': False, 'error': f'Database error: {str(e)}'}

    def delete_user(self, user_id, clerk_id=None):
        """Permanently delete a user and all their associated data"""
        if not self._check_client(): return {'success': False, 'error': 'Database connection failed'}
        try:
            # 1. Resolve all possible IDs to ensure complete deletion
            real_uuid = user_id
            u_res = self.client.table('users').select('id, clerk_id').or_(
                f'id.eq."{user_id}",clerk_id.eq."{user_id}"' + (f',clerk_id.eq."{clerk_id}"' if clerk_id else '')
            ).execute()
            
            if u_res.data:
                real_uuid = u_res.data[0].get('id', user_id)
                clerk_id = u_res.data[0].get('clerk_id', clerk_id)
                
            allowed_ids = {str(user_id), str(real_uuid), str(clerk_id)}
            allowed_ids.discard('None')
            
            # 2. Iterate and delete from all related tables
            for uid in allowed_ids:
                # Delete generated cards and analysis
                self.client.table('character_cards').delete().eq('user_id', uid).execute()
                self.client.table('personality_analysis').delete().eq('user_id', uid).execute()
                
                # Delete sessions
                self.client.table('user_sessions').delete().eq('user_id', uid).execute()
                
                # Delete invites (where user is either inviter or invited)
                self.client.table('invites').delete().eq('inviter_user_id', uid).execute()
                self.client.table('invites').delete().eq('invited_user_id', uid).execute()

                # Delete compatibility reports (ghost connections fix)
                self.client.table('compatibility_reports').delete().eq('user1_id', uid).execute()
                self.client.table('compatibility_reports').delete().eq('user2_id', uid).execute()
                
                # Finally delete the user record
                self.client.table('users').delete().eq('id', uid).execute()
                self.client.table('users').delete().eq('clerk_id', uid).execute()
                
            return {'success': True, 'message': 'Account completely deleted'}
        except Exception as e:
            return {'success': False, 'error': f'Database error: {str(e)}'}

    def link_anonymous_invite(self, connection_id, user_id):
        """Link an anonymous accepted invite to a newly verified user"""
        if not self._check_client(): return {'success': False, 'error': 'Database connection failed'}
        try:
            res = self.client.table('invites').update({'invited_user_id': user_id}).eq('id', connection_id).execute()
            if not res.data:
                return {'success': False, 'error': 'Failed to link invite'}
            return {'success': True, 'message': 'Successfully linked'}
        except Exception as e:
            return {'success': False, 'error': f'Database error: {str(e)}'}

    def save_personality_analysis(self, user_id, analysis_data, handwriting_image_path=None, brain_dominance_data=None):
        """Save personality analysis"""
        if not self._check_client(): return {'success': False, 'error': 'Database connection failed'}

        try:
            analysis_id = str(uuid.uuid4())
            current_timestamp = datetime.now().isoformat()
            
            data = {
                'analysis_id': analysis_id,
                'user_id': user_id,
                'analysis_data': json.dumps(analysis_data),
                'handwriting_image_path': handwriting_image_path,
                'brain_dominance_data': json.dumps(brain_dominance_data) if brain_dominance_data else None,
                'analysis_confidence': analysis_data.get('analysis_confidence', 'unknown'),
                'character_archetype': analysis_data.get('character_archetype', ''),
                'personality_stats': json.dumps(analysis_data.get('personality_stats', {})),
                'created_at': current_timestamp,
                'updated_at': current_timestamp
            }
            
            self.client.table('personality_analysis').insert(data).execute()
            return {'success': True, 'analysis_id': analysis_id}
        except Exception as e:
            return {'success': False, 'error': f'Failed to save analysis: {str(e)}'}

    def get_personality_analysis(self, user_id, analysis_id=None):
        """Get personality analysis"""
        if not self._check_client(): return {'success': False, 'error': 'Database connection failed'}
        
        try:
            query = self.client.table('personality_analysis').select('*').eq('user_id', user_id)
            
            if analysis_id:
                query = query.eq('analysis_id', analysis_id)
            else:
                query = query.order('created_at', desc=True).limit(1)
                
            res = query.execute()
            
            if not res.data:
                return {'success': False, 'error': 'No analysis found'}
            
            row = res.data[0]
            # Need to parse stored JSON strings back to objects
            return {
                'success': True,
                'analysis': {
                    **row,
                    'analysis_data': json.loads(row['analysis_data']),
                    'brain_dominance_data': json.loads(row['brain_dominance_data']) if row['brain_dominance_data'] else None,
                    'personality_stats': json.loads(row['personality_stats'])
                }
            }
        except Exception as e:
            return {'success': False, 'error': f'Failed to get analysis: {str(e)}'}

    def save_character_cards_data(self, analysis_id, user_id, cards_data, comparison_notes=None, generation_metadata=None):
        """Save comprehensive character cards data (JSON)"""
        if not self._check_client(): return {'success': False, 'error': 'Database connection failed'}
        
        try:
            card_id = str(uuid.uuid4())
            current_timestamp = datetime.now().isoformat()
            
            # We are storing the JSON data in the 'card_html' column (repurposing it as 'card_data')
            # and generic metadata in 'card_metadata'
            
            data = {
                'card_id': card_id,
                'analysis_id': analysis_id,
                'user_id': user_id,
                'card_html': json.dumps(cards_data), # Store the main JSON data here
                'card_metadata': json.dumps({
                    'comparison_notes': comparison_notes,
                    'generation_metadata': generation_metadata,
                    'is_json_structure': True  # Flag to indicate this is new JSON format, not HTML
                }),
                'generation_provider': generation_metadata.get('provider', 'unknown') if generation_metadata else 'unknown',
                'created_at': current_timestamp
            }
            
            self.client.table('character_cards').insert(data).execute()
            return {'success': True, 'card_id': card_id}
        except Exception as e:
            return {'success': False, 'error': f'Failed to save cards data: {str(e)}'}

    def get_character_card(self, user_id, analysis_id=None, clerk_id=None):
        """Get character card by user_id, falling back to clerk_id lookup if needed."""
        if not self._check_client(): return {'success': False, 'error': 'Database connection failed'}

        def _fetch_by_db_id(uid):
            query = self.client.table('character_cards').select('*').eq('user_id', uid)
            if analysis_id:
                query = query.eq('analysis_id', analysis_id)
            else:
                query = query.order('created_at', desc=True).limit(1)
            return query.execute()

        try:
            res = _fetch_by_db_id(user_id)

            # Fallback: if nothing found and we have a clerk_id, resolve the real DB user_id
            if not res.data and clerk_id:
                u_res = self.client.table('users').select('id').eq('clerk_id', clerk_id).execute()
                if u_res.data:
                    db_user_id = u_res.data[0]['id']
                    res = _fetch_by_db_id(db_user_id)

            if not res.data:
                return {'success': False, 'error': 'No character card found'}

            row = res.data[0]
            return {
                'success': True,
                'card': {
                    **row,
                    'card_metadata': json.loads(row['card_metadata']) if row['card_metadata'] else None
                }
            }
        except Exception as e:
            return {'success': False, 'error': f'Failed to get card: {str(e)}'}

    def get_public_card(self, card_id):
        """Get character card by card_id (public access). Supports analysis_id as fallback."""
        if not self._check_client(): return {'success': False, 'error': 'Database connection failed'}
        
        try:
            # Query by card_id against character_cards table
            res = self.client.table('character_cards').select('*').eq('card_id', card_id).execute()
            
            if res.data:
                row = res.data[0]
                owner_name = "A Friend"
                if row.get('user_id'):
                    try:
                        user_res = self.client.table('users').select('name').eq('id', row['user_id']).execute()
                        if user_res.data and user_res.data[0].get('name'):
                            owner_name = user_res.data[0]['name']
                    except Exception as e:
                        logger.warning(f"Failed to fetch owner name for card {card_id}: {e}")

                return {
                    'success': True,
                    'card': {
                        'card_id': row['card_id'],
                        'card_data': json.loads(row['card_html']),
                        'created_at': row['created_at'],
                        'owner_name': owner_name,
                        'owner_id': row['user_id']
                    }
                }
                
            # If not found in character_cards, fallback to personality_analysis
            res2 = self.client.table('personality_analysis').select('*').eq('analysis_id', card_id).execute()
            if res2.data:
                row2 = res2.data[0]
                owner_name = "A Friend"
                if row2.get('user_id'):
                    try:
                        user_res = self.client.table('users').select('name').eq('id', row2['user_id']).execute()
                        if user_res.data and user_res.data[0].get('name'):
                            owner_name = user_res.data[0]['name']
                    except Exception as e:
                        pass
                
                raw_data = row2.get('analysis_data', '{}')
                if isinstance(raw_data, str):
                    try:
                        raw_data = json.loads(raw_data)
                    except:
                        raw_data = {}
                        
                # Ensure the raw analysis data is packed into the format CharacterCardGeneration expects
                if 'cards_data' not in raw_data:
                    raw_data = {
                        'cards_data': {
                            'character_card': raw_data.get('character_archetype', {}),
                            'personality_card': raw_data,
                            'growth_card': {'tips': raw_data.get('growth_areas', [])}
                        }
                    }
                        
                return {
                    'success': True,
                    'card': {
                        'card_id': row2['analysis_id'],
                        'card_data': raw_data,
                        'created_at': row2['created_at'],
                        'owner_name': owner_name,
                        'owner_id': row2['user_id']
                    }
                }
                
            return {'success': False, 'error': 'Card not found'}
        except Exception as e:
            return {'success': False, 'error': f'Failed to get card: {str(e)}'}

    def reset_user_data(self, user_id):
        """Delete all analysis and card data for a user to allow retaking the test"""
        if not self._check_client(): return {'success': False, 'error': 'Database connection failed'}
        
        try:
            # Delete from character_cards
            self.client.table('character_cards').delete().eq('user_id', user_id).execute()
            
            # Delete from personality_analysis 
            self.client.table('personality_analysis').delete().eq('user_id', user_id).execute()
            
            # Delete from user_sessions (optional, but cleaner)
            self.client.table('user_sessions').delete().eq('user_id', user_id).execute()
            
            return {'success': True, 'message': 'User data reset successfully'}
        except Exception as e:
            logger.error(f"Failed to reset user data: {e}")
            return {'success': False, 'error': f'Failed to reset data: {str(e)}'}

    def save_compatibility_report(self, connection_id, user1_id, user2_id, theme, score, report_json):
        """Save a thematic compatibility report between two users, ensuring both users exist."""
        if not self._check_client():
            return {'success': False, 'error': 'Database connection failed'}
        try:
            # Verify both user IDs exist to satisfy foreign‑key constraints
            # We support both backend UUID and Clerk ID by checking both columns
            missing = []
            verified_user1_id = user1_id
            verified_user2_id = user2_id

            for uid, label in [(user1_id, 'user1_id'), (user2_id, 'user2_id')]:
                # Search by either primary ID or clerk_id
                res = self.client.table('users').select('id').or_(f'id.eq."{uid}",clerk_id.eq."{uid}"').execute()
                if not res.data:
                    missing.append(label)
                else:
                    # Capture the actual backend UUID to ensure FK integrity
                    if label == 'user1_id': verified_user1_id = res.data[0]['id']
                    if label == 'user2_id': verified_user2_id = res.data[0]['id']

            if missing:
                return {'success': False, 'error': f"Missing user(s): {', '.join(missing)}"}

            data = {
                'id': str(uuid.uuid4()),
                'connection_id': connection_id,
                'user1_id': verified_user1_id,
                'user2_id': verified_user2_id,
                'theme': theme,
                'score': score,
                'report_json': report_json,
                'created_at': datetime.now().isoformat()
            }
            res = self.client.table('compatibility_reports').insert(data).execute()
            if not res.data:
                return {'success': False, 'error': 'Failed to save compatibility report'}
            return {'success': True, 'report_id': res.data[0]['id']}
        except Exception as e:
            logger.error(f"Failed to save compatibility report: {e}")
            return {'success': False, 'error': str(e)}

    def get_latest_compatibility_report(self, connection_id):
        """Retrieve the latest compatibility report for a connection"""
        if not self._check_client(): return {'success': False, 'error': 'Database connection failed'}
        try:
            res = self.client.table('compatibility_reports') \
                .select('*') \
                .eq('connection_id', connection_id) \
                .order('created_at', desc=True) \
                .limit(1) \
                .execute()
            if res.data:
                return {'success': True, 'report': res.data[0]}
            return {'success': False, 'error': 'No report found'}
        except Exception as e:
            logger.error(f"Failed to fetch compatibility report: {e}")
            return {'success': False, 'error': str(e)}


    def get_all_user_compatibility_reports(self, user_id):
        """Fetch all compatibility reports where user is either user1 or user2"""
        if not self._check_client(): return {'success': False, 'error': 'Database connection failed'}
        try:
            # Resolve possible ID
            real_uuid = user_id
            u_res = self.client.table('users').select('id').or_(f'id.eq."{user_id}",clerk_id.eq."{user_id}"').execute()
            if u_res.data:
                real_uuid = u_res.data[0]['id']

            # Search by UUID or the originally passed ID just in case
            res = self.client.table('compatibility_reports').select('*').or_(
                f'user1_id.eq."{user_id}",user2_id.eq."{user_id}",user1_id.eq."{real_uuid}",user2_id.eq."{real_uuid}"'
            ).order('created_at', desc=True).execute()
            
            return {'success': True, 'reports': res.data or []}
        except Exception as e:
            logger.error(f"Failed to fetch user compatibility reports: {e}")
            return {'success': False, 'error': str(e)}

    # --- Enterprise Methods ---

    def get_enterprise_admin(self, clerk_id, organization_id=None):
        if not self._check_client(): return {'success': False, 'error': 'Database connection failed'}
        try:
            query = self.client.table('enterprise_admins').select('*, organizations(name)').eq('clerk_id', clerk_id)
            if organization_id:
                query = query.eq('organization_id', organization_id)
            res = query.execute()
            if res.data:
                admin = res.data[0]
                admin['organization_name'] = admin['organizations']['name'] if admin.get('organizations') else None
                return {'success': True, 'admin': admin}
            return {'success': False, 'error': 'Admin not found'}
        except Exception as e:
            return {'success': False, 'error': str(e)}

    def get_enterprise_admins_for_clerk(self, clerk_id):
        if not self._check_client(): return {'success': False, 'error': 'Database connection failed'}
        try:
            res = self.client.table('enterprise_admins').select('*, organizations(name)').eq('clerk_id', clerk_id).execute()
            admins = []
            for row in (res.data or []):
                org_name = row['organizations']['name'] if row.get('organizations') else 'Unknown'
                admins.append({
                    'id': row['id'],
                    'organization_id': row['organization_id'],
                    'organization_name': org_name,
                    'clerk_id': row['clerk_id'],
                    'email': row.get('email'),
                    'name': row.get('name'),
                    'role': row.get('role', 'admin')
                })
            return {'success': True, 'organizations': admins}
        except Exception as e:
            return {'success': False, 'error': str(e)}

    def create_enterprise_organization(self, clerk_id, org_name, admin_email=None, admin_name=None):
        if not self._check_client(): return {'success': False, 'error': 'Database connection failed'}
        try:
            import re
            org_slug = re.sub(r'[^a-z0-9\-]', '', org_name.lower().replace(' ', '-'))
            res_org = self.client.table('organizations').insert({'name': org_name, 'slug': org_slug}).execute()
            if not getattr(res_org, 'data', None):
                # Try with unique slug suffix
                unique_slug = f"{org_slug}-{str(uuid.uuid4())[:8]}"
                res_org = self.client.table('organizations').insert({'name': org_name, 'slug': unique_slug}).execute()
                if not getattr(res_org, 'data', None):
                    return {'success': False, 'error': 'Failed to create organization'}
            
            org = res_org.data[0]
            org_id = org['id']
            
            admin_data = {
                'organization_id': org_id,
                'clerk_id': clerk_id,
                'email': admin_email,
                'name': admin_name,
                'role': 'owner'
            }
            res_admin = self.client.table('enterprise_admins').insert(admin_data).execute()
            if getattr(res_admin, 'data', None):
                admin = res_admin.data[0]
                admin['organization_name'] = org['name']
                self.log_enterprise_activity(org_id, 'organization_created', f"Organization '{org_name}' created", admin_id=admin['id'])
                return {'success': True, 'admin': admin, 'organization': org}
            return {'success': False, 'error': 'Failed to associate admin with organization'}
        except Exception as e:
            return {'success': False, 'error': str(e)}

    def create_enterprise_invite(self, org_id, admin_id, email, name, participant_type, dept, loc, role_title, tags):
        if not self._check_client(): return {'success': False, 'error': 'Database connection failed'}
        try:
            token = str(uuid.uuid4())
            data = {
                'organization_id': org_id,
                'created_by_admin_id': admin_id,
                'token': token,
                'email': email.lower(),
                'name': name,
                'participant_type': participant_type,
                'department': dept,
                'location': loc,
                'role_title': role_title,
                'tags': tags or []
            }
            res = self.client.table('enterprise_invites').insert(data).execute()
            if res.data:
                return {'success': True, 'invite': res.data[0]}
            return {'success': False, 'error': 'Failed to create invite'}
        except Exception as e:
            return {'success': False, 'error': str(e)}

    def get_enterprise_invites(self, org_id, status=None, participant_type=None, department=None, location=None, role_title=None, tag=None):
        if not self._check_client(): return {'success': False, 'error': 'Database connection failed'}
        try:
            res = self.client.table('enterprise_invites').select('*').eq('organization_id', org_id).order('created_at', desc=True).execute()
            invites = res.data or []
            if status: invites = [i for i in invites if i.get('status') == status]
            if participant_type: invites = [i for i in invites if i.get('participant_type') == participant_type]
            if department: invites = [i for i in invites if i.get('department') == department]
            if location: invites = [i for i in invites if i.get('location') == location]
            if role_title: invites = [i for i in invites if i.get('role_title') == role_title]
            if tag: invites = [i for i in invites if tag in (i.get('tags') or [])]
            return {'success': True, 'invites': invites}
        except Exception as e:
            return {'success': False, 'error': str(e)}


    def get_invite_by_token(self, token):
        if not self._check_client(): return {'success': False, 'error': 'Database connection failed'}
        try:
            res = self.client.table('enterprise_invites').select('*, organizations(name)').eq('token', token).execute()
            if res.data:
                invite = res.data[0]
                invite['organization_name'] = invite['organizations']['name'] if invite.get('organizations') else None
                return {'success': True, 'invite': invite}
            return {'success': False, 'error': 'Invalid token'}
        except Exception as e:
            return {'success': False, 'error': str(e)}

    def update_invite_status(self, invite_id, status):
        if not self._check_client(): return {'success': False, 'error': 'Database connection failed'}
        try:
            update_data = {'status': status}
            if status == 'opened': update_data['opened_at'] = datetime.now().isoformat()
            elif status == 'started': update_data['started_at'] = datetime.now().isoformat()
            elif status == 'completed': update_data['completed_at'] = datetime.now().isoformat()
            elif status == 'cancelled': update_data['cancelled_at'] = datetime.now().isoformat()
            
            res = self.client.table('enterprise_invites').update(update_data).eq('id', invite_id).execute()
            if res.data: return {'success': True}
            return {'success': False, 'error': 'Failed to update invite status'}
        except Exception as e:
            return {'success': False, 'error': str(e)}

    def create_assessment_participant(self, org_id, invite_id, email, name, p_type, dept, loc, role, tags):
        if not self._check_client(): return {'success': False, 'error': 'Database connection failed'}
        try:
            # Check if exists
            existing = self.client.table('assessment_participants').select('*').eq('invite_id', invite_id).execute()
            if existing.data:
                return {'success': True, 'participant': existing.data[0]}
                
            data = {
                'organization_id': org_id,
                'invite_id': invite_id,
                'email': email.lower(),
                'name': name,
                'participant_type': p_type,
                'department': dept,
                'location': loc,
                'role_title': role,
                'tags': tags or [],
                'status': 'started'
            }
            res = self.client.table('assessment_participants').insert(data).execute()
            if res.data: return {'success': True, 'participant': res.data[0]}
            return {'success': False, 'error': 'Failed to create participant'}
        except Exception as e:
            return {'success': False, 'error': str(e)}

    def update_participant_status(self, participant_id, status):
        if not self._check_client(): return {'success': False, 'error': 'Database connection failed'}
        try:
            res = self.client.table('assessment_participants').update({'status': status}).eq('id', participant_id).execute()
            if res.data: return {'success': True}
            return {'success': False, 'error': 'Failed to update participant status'}
        except Exception as e:
            return {'success': False, 'error': str(e)}

    def create_enterprise_session(self, org_id, participant_id, invite_id, session_id=None):
        if not self._check_client(): return {'success': False, 'error': 'Database connection failed'}
        try:
            # Check if exists
            existing = self.client.table('enterprise_assessment_sessions').select('*').eq('invite_id', invite_id).execute()
            if existing.data:
                return {'success': True, 'session': existing.data[0]}
                
            if not session_id:
                session_id = str(uuid.uuid4())
            data = {
                'organization_id': org_id,
                'participant_id': participant_id,
                'invite_id': invite_id,
                'session_id': session_id
            }
            res = self.client.table('enterprise_assessment_sessions').insert(data).execute()
            if res.data: return {'success': True, 'session': res.data[0]}
            return {'success': False, 'error': 'Failed to create session'}
        except Exception as e:
            return {'success': False, 'error': str(e)}


    def update_enterprise_session_answers(self, session_id, answers, completed=False, brain_result=None):
        if not self._check_client(): return {'success': False, 'error': 'Database connection failed'}
        try:
            data = {'illusion_answers': answers}
            if completed:
                data['status'] = 'completed'
                data['completed_at'] = datetime.now().isoformat()
            if brain_result:
                data['brain_result'] = brain_result
                data['left_brain_score'] = brain_result.get('left_percentage')
                data['right_brain_score'] = brain_result.get('right_percentage')
                data['archetype'] = brain_result.get('dominance')
            
            res = self.client.table('enterprise_assessment_sessions').update(data).eq('session_id', session_id).execute()
            if res.data: return {'success': True, 'session': res.data[0]}
            return {'success': False, 'error': 'Failed to update session'}
        except Exception as e:
            return {'success': False, 'error': str(e)}

    def save_enterprise_analysis(self, org_id, participant_id, session_uuid, analysis_json, raw_llm, provider, model):
        if not self._check_client(): return {'success': False, 'error': 'Database connection failed'}
        try:
            # Resolve session_uuid (active session token) to the enterprise session's primary key ID
            db_session_id = session_uuid
            try:
                res_s = self.client.table('enterprise_assessment_sessions').select('id').eq('session_id', session_uuid).execute()
                if res_s.data:
                    db_session_id = res_s.data[0]['id']
            except Exception as e:
                logger.error(f"Failed to resolve session_id: {e}")

            data = {
                'organization_id': org_id,
                'participant_id': participant_id,
                'assessment_session_id': db_session_id,
                'analysis_json': analysis_json,
                'raw_llm_response': raw_llm,
                'model_provider': provider,
                'model_name': model
            }
            check = self.client.table('enterprise_personality_analysis').select('id').eq('participant_id', participant_id).execute()
            if check.data:
                res = self.client.table('enterprise_personality_analysis').update(data).eq('id', check.data[0]['id']).execute()
            else:
                res = self.client.table('enterprise_personality_analysis').insert(data).execute()
                
            if res.data: return {'success': True}
            return {'success': False, 'error': 'Failed to save analysis'}
        except Exception as e:
            return {'success': False, 'error': str(e)}

    def save_enterprise_character_cards(self, org_id, participant_id, session_uuid, p_card, c_card, g_card, raw_cards):
        if not self._check_client(): return {'success': False, 'error': 'Database connection failed'}
        try:
            # Resolve session_uuid (active session token) to the enterprise session's primary key ID
            db_session_id = session_uuid
            try:
                res_s = self.client.table('enterprise_assessment_sessions').select('id').eq('session_id', session_uuid).execute()
                if res_s.data:
                    db_session_id = res_s.data[0]['id']
            except Exception as e:
                logger.error(f"Failed to resolve session_id: {e}")

            data = {
                'organization_id': org_id,
                'participant_id': participant_id,
                'assessment_session_id': db_session_id,
                'personality_card': p_card,
                'character_card': c_card,
                'growth_card': g_card,
                'raw_cards_json': raw_cards
            }
            check = self.client.table('enterprise_character_cards').select('id').eq('participant_id', participant_id).execute()
            if check.data:
                res = self.client.table('enterprise_character_cards').update(data).eq('id', check.data[0]['id']).execute()
            else:
                res = self.client.table('enterprise_character_cards').insert(data).execute()
                
            if res.data: return {'success': True}
            return {'success': False, 'error': 'Failed to save cards'}
        except Exception as e:
            return {'success': False, 'error': str(e)}

    def mark_analysis_failed(self, org_id, participant_id, session_uuid, error_msg):
        if not self._check_client(): return
        try:
            # Resolve session_uuid (active session token) to the enterprise session's primary key ID
            db_session_id = session_uuid
            try:
                res_s = self.client.table('enterprise_assessment_sessions').select('id').eq('session_id', session_uuid).execute()
                if res_s.data:
                    db_session_id = res_s.data[0]['id']
            except Exception as e:
                logger.error(f"Failed to resolve session_id: {e}")

            data = {
                'organization_id': org_id,
                'participant_id': participant_id,
                'assessment_session_id': db_session_id,
                'raw_cards_json': {
                    'analysis_failed': True,
                    'error_message': error_msg
                }
            }
            check = self.client.table('enterprise_character_cards').select('id').eq('participant_id', participant_id).execute()
            if check.data:
                self.client.table('enterprise_character_cards').update(data).eq('id', check.data[0]['id']).execute()
            else:
                self.client.table('enterprise_character_cards').insert(data).execute()
        except Exception as e:
            logger.error(f"Failed to mark analysis as failed: {e}")

    def log_enterprise_activity(self, org_id, event_type, message, admin_id=None, participant_id=None, invite_id=None, meta=None):
        if not self._check_client(): return
        try:
            data = {
                'organization_id': org_id,
                'event_type': event_type,
                'event_message': message,
                'metadata': meta or {}
            }
            if admin_id: data['actor_admin_id'] = admin_id
            if participant_id: data['participant_id'] = participant_id
            if invite_id: data['invite_id'] = invite_id
            self.client.table('enterprise_activity_log').insert(data).execute()
        except Exception as e:
            logger.error(f"Failed to log enterprise activity: {e}")

    def get_enterprise_participants(self, org_id, status=None, participant_type=None, department=None, location=None, role_title=None, tag=None):
        if not self._check_client(): return {'success': False, 'error': 'Database connection failed'}
        try:
            # We want to join with assessment_sessions to get the latest completion data
            res = self.client.table('assessment_participants').select(
                '*, enterprise_assessment_sessions(*), enterprise_character_cards(character_card, personality_card)'
            ).eq('organization_id', org_id).order('created_at', desc=True).execute()
            participants = res.data or []
            if status: participants = [p for p in participants if p.get('status') == status]
            if participant_type: participants = [p for p in participants if p.get('participant_type') == participant_type]
            if department: participants = [p for p in participants if p.get('department') == department]
            if location: participants = [p for p in participants if p.get('location') == location]
            if role_title: participants = [p for p in participants if p.get('role_title') == role_title]
            if tag: participants = [p for p in participants if tag in (p.get('tags') or [])]
            return {'success': True, 'participants': participants}
        except Exception as e:
            return {'success': False, 'error': str(e)}


    def get_enterprise_participant_details(self, org_id, participant_id):
        if not self._check_client(): return {'success': False, 'error': 'Database connection failed'}
        try:
            res = self.client.table('assessment_participants').select(
                '*, enterprise_assessment_sessions(*), enterprise_character_cards(*), enterprise_personality_analysis(*)'
            ).eq('organization_id', org_id).eq('id', participant_id).execute()
            if res.data: return {'success': True, 'participant': res.data[0]}
            return {'success': False, 'error': 'Participant not found'}
        except Exception as e:
            return {'success': False, 'error': str(e)}

    def delete_participant(self, org_id, participant_id):
        if not self._check_client(): return {'success': False, 'error': 'Database connection failed'}
        try:
            # First get the invite_id before deleting
            p_data = self.client.table('assessment_participants').select('invite_id').eq('id', participant_id).execute()
            
            res = self.client.table('assessment_participants').delete().eq('organization_id', org_id).eq('id', participant_id).execute()
            
            # If deleted, also delete the invite to fully remove the result
            if p_data.data and p_data.data[0].get('invite_id'):
                invite_id = p_data.data[0]['invite_id']
                self.client.table('enterprise_invites').delete().eq('id', invite_id).execute()
                
            if hasattr(res, 'data'):
                return {'success': True}
            return {'success': False, 'error': 'Failed to delete participant'}
        except Exception as e:
            return {'success': False, 'error': str(e)}

    def get_enterprise_overview(self, org_id):
        if not self._check_client(): return {'success': False, 'error': 'Database connection failed'}
        try:
            participants = self.client.table('assessment_participants').select('*', count='exact').eq('organization_id', org_id).execute()
            completed = self.client.table('assessment_participants').select('*', count='exact').eq('organization_id', org_id).eq('status', 'completed').execute()
            invites = self.client.table('enterprise_invites').select('*', count='exact').eq('organization_id', org_id).eq('status', 'pending').execute()
            started = self.client.table('assessment_participants').select('*', count='exact').eq('organization_id', org_id).eq('status', 'started').execute()
            activities = self.client.table('enterprise_activity_log').select('*').eq('organization_id', org_id).order('created_at', desc=True).limit(5).execute()
            
            # Fetch sessions to compute persona distribution & average brain balance
            sessions_res = self.client.table('enterprise_assessment_sessions').select('archetype, left_brain_score, right_brain_score').eq('organization_id', org_id).eq('status', 'completed').execute()
            sessions = sessions_res.data or []
            
            persona_dist = {}
            left_sum = 0
            right_sum = 0
            completed_count = 0
            for s in sessions:
                arch = s.get('archetype')
                if arch:
                    persona_dist[arch] = persona_dist.get(arch, 0) + 1
                left = s.get('left_brain_score')
                right = s.get('right_brain_score')
                if left is not None and right is not None:
                    left_sum += float(left)
                    right_sum += float(right)
                    completed_count += 1
            
            avg_left = round(left_sum / completed_count, 1) if completed_count > 0 else 50.0
            avg_right = round(right_sum / completed_count, 1) if completed_count > 0 else 50.0
            
            # Fetch participants to compute department completion summary
            participants_data_res = self.client.table('assessment_participants').select('department, status').eq('organization_id', org_id).execute()
            participants_list = participants_data_res.data or []
            dept_stats = {}
            for p in participants_list:
                dept = p.get('department') or 'Unassigned'
                status = p.get('status')
                if dept not in dept_stats:
                    dept_stats[dept] = {'total': 0, 'completed': 0}
                dept_stats[dept]['total'] += 1
                if status == 'completed':
                    dept_stats[dept]['completed'] += 1
            
            return {
                'success': True,
                'overview': {
                    'total_participants': participants.count if hasattr(participants, 'count') else len(participants.data),
                    'completed_assessments': completed.count if hasattr(completed, 'count') else len(completed.data),
                    'pending_invites': invites.count if hasattr(invites, 'count') else len(invites.data),
                    'started_assessments': started.count if hasattr(started, 'count') else len(started.data),
                    'recent_activity': activities.data or [],
                    'persona_distribution': persona_dist,
                    'average_brain_balance': {
                        'left_percentage': avg_left,
                        'right_percentage': avg_right
                    },
                    'department_completion_summary': dept_stats
                }
            }

        except Exception as e:
            return {'success': False, 'error': str(e)}

    def update_participant_details(self, org_id, participant_id, name, dept, role_title, participant_type):
        if not self._check_client(): return {'success': False, 'error': 'Database connection failed'}
        try:
            update_data = {}
            if name is not None: update_data['name'] = name
            if dept is not None: update_data['department'] = dept
            if role_title is not None: update_data['role_title'] = role_title
            if participant_type is not None: update_data['participant_type'] = participant_type
            
            res = self.client.table('assessment_participants').update(update_data).eq('organization_id', org_id).eq('id', participant_id).execute()
            
            # Also update invite if name or participant_type or department/role changed
            p_data = self.client.table('assessment_participants').select('invite_id').eq('id', participant_id).execute()
            if p_data.data and p_data.data[0].get('invite_id'):
                invite_id = p_data.data[0]['invite_id']
                invite_update = {}
                if name is not None: invite_update['name'] = name
                if dept is not None: invite_update['department'] = dept
                if role_title is not None: invite_update['role_title'] = role_title
                if participant_type is not None: invite_update['participant_type'] = participant_type
                self.client.table('enterprise_invites').update(invite_update).eq('id', invite_id).execute()
                
            if hasattr(res, 'data'):
                return {'success': True}
            return {'success': False, 'error': 'Failed to update participant'}
        except Exception as e:
            return {'success': False, 'error': str(e)}

    def get_enterprise_analytics(self, org_id):
        if not self._check_client(): return {'success': False, 'error': 'Database connection failed'}
        try:
            # 1. Fetch all participants
            p_res = self.client.table('assessment_participants').select('*').eq('organization_id', org_id).execute()
            participants = p_res.data or []
            
            # 2. Fetch all completed sessions
            s_res = self.client.table('enterprise_assessment_sessions').select('*').eq('organization_id', org_id).eq('status', 'completed').execute()
            sessions = s_res.data or []
            
            # Build participant lookup map by participant_id
            session_map = {}
            for s in sessions:
                p_id = s.get('participant_id')
                if p_id:
                    session_map[p_id] = s
            
            # 3. Grouping aggregates
            depts = {}
            locations = {}
            roles = {}
            personas = {}
            cognitive_styles = {'left_dominant': 0, 'right_dominant': 0, 'balanced': 0}
            
            total_completions = len(sessions)
            total_participants = len(participants)
            
            # Process completions and participants
            for p in participants:
                p_id = p['id']
                dept = p.get('department') or 'Unassigned'
                loc = p.get('location') or 'Remote'
                role = p.get('role_title') or 'General Role'
                status = p.get('status')
                
                # Retrieve session info if completed
                session = session_map.get(p_id)
                left_score = None
                right_score = None
                arch = None
                
                if session:
                    left_score = session.get('left_brain_score')
                    right_score = session.get('right_brain_score')
                    arch = session.get('archetype')
                    if arch:
                        personas[arch] = personas.get(arch, 0) + 1
                    
                    if left_score is not None and right_score is not None:
                        left_val = float(left_score)
                        right_val = float(right_score)
                        if left_val > right_val + 5:
                            cognitive_styles['left_dominant'] += 1
                        elif right_val > left_val + 5:
                            cognitive_styles['right_dominant'] += 1
                        else:
                            cognitive_styles['balanced'] += 1
                
                # Dept aggregation
                if dept not in depts:
                    depts[dept] = {'total': 0, 'completed': 0, 'left_sum': 0.0, 'right_sum': 0.0, 'comp_with_scores': 0}
                depts[dept]['total'] += 1
                if status == 'completed':
                    depts[dept]['completed'] += 1
                    if left_score is not None and right_score is not None:
                        depts[dept]['left_sum'] += float(left_score)
                        depts[dept]['right_sum'] += float(right_score)
                        depts[dept]['comp_with_scores'] += 1

                # Location aggregation
                if loc not in locations:
                    locations[loc] = {'total': 0, 'completed': 0, 'left_sum': 0.0, 'right_sum': 0.0, 'comp_with_scores': 0}
                locations[loc]['total'] += 1
                if status == 'completed':
                    locations[loc]['completed'] += 1
                    if left_score is not None and right_score is not None:
                        locations[loc]['left_sum'] += float(left_score)
                        locations[loc]['right_sum'] += float(right_score)
                        locations[loc]['comp_with_scores'] += 1

                # Role aggregation
                if role not in roles:
                    roles[role] = {'total': 0, 'completed': 0, 'left_sum': 0.0, 'right_sum': 0.0, 'comp_with_scores': 0}
                roles[role]['total'] += 1
                if status == 'completed':
                    roles[role]['completed'] += 1
                    if left_score is not None and right_score is not None:
                        roles[role]['left_sum'] += float(left_score)
                        roles[role]['right_sum'] += float(right_score)
                        roles[role]['comp_with_scores'] += 1

            # Format averages
            formatted_depts = []
            for name, d in depts.items():
                count = d['comp_with_scores']
                avg_left = round(d['left_sum'] / count, 1) if count > 0 else 50.0
                avg_right = round(d['right_sum'] / count, 1) if count > 0 else 50.0
                formatted_depts.append({
                    'name': name,
                    'total': d['total'],
                    'completed': d['completed'],
                    'average_brain_balance': {'left': avg_left, 'right': avg_right}
                })

            formatted_locations = []
            for name, l in locations.items():
                count = l['comp_with_scores']
                avg_left = round(l['left_sum'] / count, 1) if count > 0 else 50.0
                avg_right = round(l['right_sum'] / count, 1) if count > 0 else 50.0
                formatted_locations.append({
                    'name': name,
                    'total': l['total'],
                    'completed': l['completed'],
                    'average_brain_balance': {'left': avg_left, 'right': avg_right}
                })

            formatted_roles = []
            for name, r in roles.items():
                count = r['comp_with_scores']
                avg_left = round(r['left_sum'] / count, 1) if count > 0 else 50.0
                avg_right = round(r['right_sum'] / count, 1) if count > 0 else 50.0
                formatted_roles.append({
                    'name': name,
                    'total': r['total'],
                    'completed': r['completed'],
                    'average_brain_balance': {'left': avg_left, 'right': avg_right}
                })

            return {
                'success': True,
                'analytics': {
                    'total_participants': total_participants,
                    'completed_assessments': total_completions,
                    'department_breakdown': formatted_depts,
                    'location_breakdown': formatted_locations,
                    'role_distribution': formatted_roles,
                    'persona_distribution': personas,
                    'cognitive_profiles': cognitive_styles
                }
            }
        except Exception as e:
            logger.error(f"Failed to fetch enterprise analytics: {e}")
            return {'success': False, 'error': str(e)}

    def save_enterprise_insight(self, org_id, category, insight_text, metadata=None):
        if not self._check_client(): return {'success': False, 'error': 'Database connection failed'}
        try:
            data = {
                'id': str(uuid.uuid4()),
                'organization_id': org_id,
                'category': category,
                'insight_text': insight_text,
                'metadata': metadata or {},
                'created_at': datetime.now().isoformat(),
                'updated_at': datetime.now().isoformat()
            }
            try:
                res = self.client.table('enterprise_insights').insert(data).execute()
                if res.data:
                    return {'success': True, 'insight_id': res.data[0]['id']}
            except Exception as dberr:
                logger.warning(f"Failed to write to enterprise_insights table, falling back to local file: {dberr}")
                os.makedirs('scratch/insights', exist_ok=True)
                filepath = f"scratch/insights/{org_id}_{category}.json"
                with open(filepath, 'w') as f:
                    json.dump(data, f)
                return {'success': True, 'insight_id': data['id'], 'fallback': True}
            
            return {'success': False, 'error': 'Failed to save insight'}
        except Exception as e:
            logger.error(f"Failed to save enterprise insight: {e}")
            return {'success': False, 'error': str(e)}

    def get_enterprise_insights(self, org_id):
        if not self._check_client(): return {'success': False, 'error': 'Database connection failed'}
        try:
            try:
                res = self.client.table('enterprise_insights')\
                    .select('*')\
                    .eq('organization_id', org_id)\
                    .order('created_at', desc=True)\
                    .execute()
                if res.data is not None:
                    return {'success': True, 'insights': res.data}
            except Exception as dberr:
                logger.warning(f"Failed to query enterprise_insights table, falling back to local files: {dberr}")
                insights = []
                dirpath = "scratch/insights"
                if os.path.exists(dirpath):
                    for filename in os.listdir(dirpath):
                        if filename.startswith(org_id) and filename.endswith('.json'):
                            try:
                                with open(os.path.join(dirpath, filename), 'r') as f:
                                    insights.append(json.load(f))
                            except Exception:
                                continue
                insights.sort(key=lambda x: x.get('created_at', ''), reverse=True)
                return {'success': True, 'insights': insights, 'fallback': True}
            
            return {'success': True, 'insights': []}
        except Exception as e:
            logger.error(f"Failed to get enterprise insights: {e}")
            return {'success': False, 'error': str(e)}

    def save_enterprise_compatibility_report(self, org_id, p1_id, p2_id, theme, score, report_json):
        if not self._check_client(): return {'success': False, 'error': 'Database connection failed'}
        try:
            data = {
                'id': str(uuid.uuid4()),
                'organization_id': org_id,
                'participant1_id': p1_id,
                'participant2_id': p2_id,
                'theme': theme,
                'score': score,
                'report_json': report_json,
                'created_at': datetime.now().isoformat(),
                'updated_at': datetime.now().isoformat()
            }
            try:
                res = self.client.table('enterprise_compatibility_reports').insert(data).execute()
                if res.data:
                    return {'success': True, 'report_id': res.data[0]['id']}
            except Exception as dberr:
                logger.warning(f"Failed to write to enterprise_compatibility_reports table, falling back to local file: {dberr}")
                os.makedirs('scratch/compatibility', exist_ok=True)
                sorted_ids = sorted([p1_id, p2_id])
                filepath = f"scratch/compatibility/{org_id}_{sorted_ids[0]}_{sorted_ids[1]}.json"
                with open(filepath, 'w') as f:
                    json.dump(data, f)
                return {'success': True, 'report_id': data['id'], 'fallback': True}
                
            return {'success': False, 'error': 'Failed to save compatibility report'}
        except Exception as e:
            logger.error(f"Failed to save enterprise compatibility report: {e}")
            return {'success': False, 'error': str(e)}

    def get_latest_enterprise_compatibility_report(self, org_id, p1_id, p2_id):
        if not self._check_client(): return {'success': False, 'error': 'Database connection failed'}
        try:
            try:
                res = self.client.table('enterprise_compatibility_reports')\
                    .select('*')\
                    .eq('organization_id', org_id)\
                    .eq('participant1_id', p1_id)\
                    .eq('participant2_id', p2_id)\
                    .order('created_at', desc=True)\
                    .limit(1)\
                    .execute()
                if res.data:
                    return {'success': True, 'report': res.data[0]}
                
                res = self.client.table('enterprise_compatibility_reports')\
                    .select('*')\
                    .eq('organization_id', org_id)\
                    .eq('participant1_id', p2_id)\
                    .eq('participant2_id', p1_id)\
                    .order('created_at', desc=True)\
                    .limit(1)\
                    .execute()
                if res.data:
                    return {'success': True, 'report': res.data[0]}
                    
            except Exception as dberr:
                logger.warning(f"Failed to query enterprise_compatibility_reports table, falling back to local files: {dberr}")
                sorted_ids = sorted([p1_id, p2_id])
                filepath = f"scratch/compatibility/{org_id}_{sorted_ids[0]}_{sorted_ids[1]}.json"
                if os.path.exists(filepath):
                    try:
                        with open(filepath, 'r') as f:
                            report_data = json.load(f)
                            return {'success': True, 'report': report_data, 'fallback': True}
                    except Exception:
                        pass
            
            return {'success': False, 'error': 'No report found'}
        except Exception as e:
            logger.error(f"Failed to get latest enterprise compatibility report: {e}")
            return {'success': False, 'error': str(e)}

    def save_enterprise_role(self, org_id, title, description, requirements=None, ideal_profile=None):
        if not self._check_client(): return {'success': False, 'error': 'Database connection failed'}
        try:
            data = {
                'id': str(uuid.uuid4()),
                'organization_id': org_id,
                'title': title,
                'description': description or '',
                'requirements': requirements or '',
                'ideal_profile': ideal_profile or {},
                'created_at': datetime.now().isoformat()
            }
            try:
                res = self.client.table('enterprise_roles').insert(data).execute()
                if res.data:
                    return {'success': True, 'role_id': res.data[0]['id']}
            except Exception as dberr:
                logger.warning(f"Failed to write to enterprise_roles table, falling back to local file: {dberr}")
                os.makedirs('scratch/roles', exist_ok=True)
                filepath = f"scratch/roles/{org_id}_{data['id']}.json"
                with open(filepath, 'w') as f:
                    json.dump(data, f)
                return {'success': True, 'role_id': data['id'], 'fallback': True}
            
            return {'success': False, 'error': 'Failed to save role'}
        except Exception as e:
            logger.error(f"Failed to save enterprise role: {e}")
            return {'success': False, 'error': str(e)}

    def get_enterprise_roles(self, org_id):
        if not self._check_client(): return {'success': False, 'error': 'Database connection failed'}
        try:
            try:
                res = self.client.table('enterprise_roles')\
                    .select('*')\
                    .eq('organization_id', org_id)\
                    .order('created_at', desc=True)\
                    .execute()
                if res.data is not None:
                    return {'success': True, 'roles': res.data}
            except Exception as dberr:
                logger.warning(f"Failed to query enterprise_roles table, falling back to local files: {dberr}")
                roles = []
                dirpath = "scratch/roles"
                if os.path.exists(dirpath):
                    for filename in os.listdir(dirpath):
                        if filename.startswith(org_id) and filename.endswith('.json'):
                            try:
                                with open(os.path.join(dirpath, filename), 'r') as f:
                                    roles.append(json.load(f))
                            except Exception:
                                continue
                roles.sort(key=lambda x: x.get('created_at', ''), reverse=True)
                return {'success': True, 'roles': roles, 'fallback': True}
            
            return {'success': True, 'roles': []}
        except Exception as e:
            logger.error(f"Failed to get enterprise roles: {e}")
            return {'success': False, 'error': str(e)}

    def delete_enterprise_role(self, org_id, role_id):
        if not self._check_client(): return {'success': False, 'error': 'Database connection failed'}
        try:
            try:
                res = self.client.table('enterprise_roles')\
                    .delete()\
                    .eq('organization_id', org_id)\
                    .eq('id', role_id)\
                    .execute()
                return {'success': True}
            except Exception as dberr:
                logger.warning(f"Failed to delete from enterprise_roles table, falling back to local files: {dberr}")
                filepath = f"scratch/roles/{org_id}_{role_id}.json"
                if os.path.exists(filepath):
                    os.remove(filepath)
                fit_dir = "scratch/role_fits"
                if os.path.exists(fit_dir):
                    for filename in os.listdir(fit_dir):
                        if filename.startswith(f"{org_id}_{role_id}_") and filename.endswith('.json'):
                            try:
                                os.remove(os.path.join(fit_dir, filename))
                            except Exception:
                                continue
                return {'success': True, 'fallback': True}
        except Exception as e:
            logger.error(f"Failed to delete enterprise role: {e}")
            return {'success': False, 'error': str(e)}

    def save_enterprise_role_fit(self, org_id, role_id, participant_id, fit_score, report_json):
        if not self._check_client(): return {'success': False, 'error': 'Database connection failed'}
        try:
            data = {
                'id': str(uuid.uuid4()),
                'organization_id': org_id,
                'role_id': role_id,
                'participant_id': participant_id,
                'fit_score': fit_score,
                'report_json': report_json,
                'created_at': datetime.now().isoformat()
            }
            try:
                res = self.client.table('enterprise_role_fit_reports').upsert(
                    data, on_conflict='role_id,participant_id'
                ).execute()
                if res.data:
                    return {'success': True, 'report_id': res.data[0]['id']}
            except Exception as dberr:
                logger.warning(f"Failed to upsert to enterprise_role_fit_reports table, falling back to local file: {dberr}")
                os.makedirs('scratch/role_fits', exist_ok=True)
                filepath = f"scratch/role_fits/{org_id}_{role_id}_{participant_id}.json"
                with open(filepath, 'w') as f:
                    json.dump(data, f)
                return {'success': True, 'report_id': data['id'], 'fallback': True}
            
            return {'success': False, 'error': 'Failed to save role fit report'}
        except Exception as e:
            logger.error(f"Failed to save enterprise role fit report: {e}")
            return {'success': False, 'error': str(e)}

    def get_latest_enterprise_role_fit(self, org_id, role_id, participant_id):
        if not self._check_client(): return {'success': False, 'error': 'Database connection failed'}
        try:
            try:
                res = self.client.table('enterprise_role_fit_reports')\
                    .select('*')\
                    .eq('organization_id', org_id)\
                    .eq('role_id', role_id)\
                    .eq('participant_id', participant_id)\
                    .order('created_at', desc=True)\
                    .limit(1)\
                    .execute()
                if res.data:
                    return {'success': True, 'report': res.data[0]}
            except Exception as dberr:
                logger.warning(f"Failed to query enterprise_role_fit_reports table, falling back to local files: {dberr}")
                filepath = f"scratch/role_fits/{org_id}_{role_id}_{participant_id}.json"
                if os.path.exists(filepath):
                    try:
                        with open(filepath, 'r') as f:
                            report_data = json.load(f)
                            return {'success': True, 'report': report_data, 'fallback': True}
                    except Exception:
                        pass
            
            return {'success': False, 'error': 'No role fit report found'}
        except Exception as e:
            logger.error(f"Failed to get latest enterprise role fit report: {e}")
            return {'success': False, 'error': str(e)}

    def get_enterprise_role_fits(self, org_id, role_id):
        if not self._check_client(): return {'success': False, 'error': 'Database connection failed'}
        try:
            try:
                res = self.client.table('enterprise_role_fit_reports')\
                    .select('*')\
                    .eq('organization_id', org_id)\
                    .eq('role_id', role_id)\
                    .order('created_at', desc=True)\
                    .execute()
                if res.data is not None:
                    return {'success': True, 'reports': res.data}
            except Exception as dberr:
                logger.warning(f"Failed to query enterprise_role_fit_reports table, falling back to local files: {dberr}")
                reports = []
                dirpath = "scratch/role_fits"
                if os.path.exists(dirpath):
                    prefix = f"{org_id}_{role_id}_"
                    for filename in os.listdir(dirpath):
                        if filename.startswith(prefix) and filename.endswith('.json'):
                            try:
                                with open(os.path.join(dirpath, filename), 'r') as f:
                                    reports.append(json.load(f))
                            except Exception:
                                continue
                reports.sort(key=lambda x: x.get('created_at', ''), reverse=True)
                return {'success': True, 'reports': reports, 'fallback': True}
            
            return {'success': True, 'reports': []}
        except Exception as e:
            logger.error(f"Failed to get enterprise role fit reports: {e}")
            return {'success': False, 'error': str(e)}

# Global database instance for application-wide use
application_database = Database()
