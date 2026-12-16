"""update_repertoire_prix_structure

Revision ID: update_rpr_001
Revises: ea4883c8baa5
Create Date: 2026-05-15

"""
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision = 'update_rpr_001'
down_revision = 'ea4883c8baa5'
branch_labels = None
depends_on = None


def upgrade():
    # Supprimer les anciennes colonnes si elles existent
    op.execute("ALTER TABLE repertoire_prix DROP COLUMN IF EXISTS unite CASCADE")
    op.execute("ALTER TABLE repertoire_prix DROP COLUMN IF EXISTS prix_unitaire CASCADE")
    op.execute("ALTER TABLE repertoire_prix DROP COLUMN IF EXISTS embedding CASCADE")
    
    # Ajouter la colonne code si elle n'existe pas
    op.execute("""
        DO $$ 
        BEGIN
            IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                          WHERE table_name='repertoire_prix' AND column_name='code') THEN
                ALTER TABLE repertoire_prix ADD COLUMN code VARCHAR(20) UNIQUE NOT NULL DEFAULT '';
                CREATE INDEX IF NOT EXISTS ix_repertoire_prix_code ON repertoire_prix(code);
            END IF;
        END $$;
    """)
    
    # Ajouter les nouvelles colonnes si elles n'existent pas
    op.execute("""
        DO $$ 
        BEGIN
            IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                          WHERE table_name='repertoire_prix' AND column_name='unite_mesure') THEN
                ALTER TABLE repertoire_prix ADD COLUMN unite_mesure VARCHAR(50) NOT NULL DEFAULT '';
            END IF;
            
            IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                          WHERE table_name='repertoire_prix' AND column_name='prix_bi') THEN
                ALTER TABLE repertoire_prix ADD COLUMN prix_bi NUMERIC(12,2) NOT NULL DEFAULT 0;
            END IF;
            
            IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                          WHERE table_name='repertoire_prix' AND column_name='prix_bs') THEN
                ALTER TABLE repertoire_prix ADD COLUMN prix_bs NUMERIC(12,2) NOT NULL DEFAULT 0;
            END IF;
            
            IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                          WHERE table_name='repertoire_prix' AND column_name='categorie') THEN
                ALTER TABLE repertoire_prix ADD COLUMN categorie TEXT;
            END IF;
            
            IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                          WHERE table_name='repertoire_prix' AND column_name='date_mise_a_jour') THEN
                ALTER TABLE repertoire_prix ADD COLUMN date_mise_a_jour DATE NOT NULL DEFAULT CURRENT_DATE;
            END IF;
            
            IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                          WHERE table_name='repertoire_prix' AND column_name='famille') THEN
                ALTER TABLE repertoire_prix ADD COLUMN famille TEXT;
            END IF;
            
            IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                          WHERE table_name='repertoire_prix' AND column_name='description') THEN
                ALTER TABLE repertoire_prix ADD COLUMN description TEXT;
            END IF;
            
            IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                          WHERE table_name='repertoire_prix' AND column_name='specifications') THEN
                ALTER TABLE repertoire_prix ADD COLUMN specifications TEXT;
            END IF;
        END $$;
    """)


def downgrade():
    # Supprimer les nouvelles colonnes
    op.drop_column('repertoire_prix', 'specifications')
    op.drop_column('repertoire_prix', 'description')
    op.drop_column('repertoire_prix', 'famille')
    op.drop_column('repertoire_prix', 'date_mise_a_jour')
    op.drop_column('repertoire_prix', 'categorie')
    op.drop_column('repertoire_prix', 'prix_bs')
    op.drop_column('repertoire_prix', 'prix_bi')
    op.drop_column('repertoire_prix', 'unite_mesure')
    op.drop_index('ix_repertoire_prix_code', table_name='repertoire_prix')
    op.drop_column('repertoire_prix', 'code')
    
    # Restaurer les anciennes colonnes
    op.add_column('repertoire_prix', sa.Column('unite', sa.String(50), nullable=False))
    op.add_column('repertoire_prix', sa.Column('prix_unitaire', sa.Numeric(15, 2), nullable=False))
